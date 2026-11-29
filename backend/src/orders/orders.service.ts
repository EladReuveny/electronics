import { getError } from '@app/common/utils/utils';
import { DB_CLIENT } from '@app/infrastructure/db/db.constants';
import { carts, items, orders, products } from '@app/infrastructure/db/schema';
import type {
  Db,
  Item,
  Order,
  Product,
} from '@app/infrastructure/db/schema.types';
import { NotificationsService } from '@app/infrastructure/notifications/notifications.service';
import { STRIPE_CLIENT } from '@app/infrastructure/payments/providers/stripe.provider';
import {
  REDIS_CACHE_TTL_SECONDS,
  REDIS_CLIENT,
} from '@app/infrastructure/redis/redis.constants';
import { RedisService } from '@app/infrastructure/redis/redis.service';
import {
  BadGatewayException,
  BadRequestException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { and, count, eq, gte, sql } from 'drizzle-orm';
import XMLBuilder from 'fast-xml-builder';
import Redis from 'ioredis';
import { Logger } from 'pino-nestjs';
import Stripe from 'stripe';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';

@Injectable()
export class OrdersService {
  private readonly CANCELLATION_TIMELINE_IN_DAYS = 7;

  constructor(
    @Inject(DB_CLIENT) private readonly db: Db,
    private readonly logger: Logger,
    private readonly notificationsService: NotificationsService,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    private readonly redisService: RedisService,
    @Inject(STRIPE_CLIENT) private readonly stripe: Stripe,
    private readonly configService: ConfigService,
  ) {}

  async checkout(
    userId: string,
    createOrderDto: CreateOrderDto,
    checkoutAttemptId: string,
  ) {
    const cart = await this.db.query.carts.findFirst({
      where: {
        userId,
      },
      with: { items: { with: { product: true } } },
    });

    if (!cart) {
      throw new NotFoundException(`Cart not found for user with id ${userId}`);
    }

    if (cart.items.length === 0) {
      throw new BadRequestException(
        'Cart is empty. Add products to cart first',
      );
    }

    for (const item of cart.items) {
      if (!item.product || item.product.stockQuantity < item.quantity) {
        throw new BadRequestException(
          `Insufficient stock for product ${item.product?.name}. Only ${item.product?.stockQuantity} available in stock`,
        );
      }
    }

    const user = await this.db.query.users.findFirst({
      where: {
        id: userId,
      },
      columns: {
        email: true,
      },
    });

    try {
      const session = await this.stripe.checkout.sessions.create(
        {
          mode: 'payment',
          customer_email: user?.email,
          line_items: cart.items.map((item) => ({
            price_data: {
              currency: 'usd',
              product_data: {
                name: item.product?.name ?? '',
                description: item.product?.description ?? '',
                images: [item.product?.imageUrl ?? ''],
              },
              unit_amount: Math.round((item.product?.price ?? 0) * 100),
            },
            quantity: item.quantity,
          })),
          metadata: {
            userId,
            shippingAddress: createOrderDto.shippingAddress,
          },
          success_url: `${this.configService.getOrThrow<string>('FRONTEND_URL')}/orders?success=true&sessionId={CHECKOUT_SESSION_ID}`,
          cancel_url: `${this.configService.getOrThrow<string>('FRONTEND_URL')}/cart?cancelled=true`,
        },
        {
          idempotencyKey: `checkout:${checkoutAttemptId}`,
        },
      );

      return {
        url: session.url,
      };
    } catch (err: unknown) {
      this.logger.error(err);
      throw new BadGatewayException('Unable to create checkout session');
    }
  }

  async handleStripeWebhook(session: Stripe.Checkout.Session) {
    if (session.payment_status !== 'paid') {
      return;
    }

    const userId = session.metadata?.userId;
    const shippingAddress = session.metadata?.shippingAddress;

    if (!userId || !shippingAddress) {
      throw new BadRequestException(
        'Missing required details in session metadata',
      );
    }

    const totalCost = (session.amount_total ?? 0) / 100;
    const sessionId = session.id;

    const cart = await this.db.query.carts.findFirst({
      where: {
        userId,
      },
      with: { items: { with: { product: true } } },
    });

    if (!cart) {
      throw new NotFoundException(`Cart not found for user with id ${userId}`);
    }

    if (cart.items.length === 0) {
      throw new BadRequestException(
        'Cart is empty. Add products to cart first',
      );
    }

    const order = await this.db.transaction(async (tx) => {
      const [newOrder] = await tx
        .insert(orders)
        .values({
          totalCost,
          shippingAddress: shippingAddress,
          userId: userId,
          stripeSessionId: sessionId,
        })
        .onConflictDoNothing({
          target: [orders.stripeSessionId],
        })
        .returning({ id: orders.id });

      if (!newOrder) {
        return;
      }

      for (const item of cart.items) {
        const [updatedProduct] = await tx
          .update(products)
          .set({
            stockQuantity: sql`${products.stockQuantity} - ${item.quantity}`,
          })
          .where(
            and(
              eq(products.id, item.productId),
              gte(products.stockQuantity, item.quantity),
            ),
          )
          .returning({ id: products.id });

        if (!updatedProduct) {
          throw new BadRequestException(
            `Insufficient stock for product ${item.product?.name}. Only ${item.product?.stockQuantity} available in stock`,
          );
        }

        await tx
          .update(items)
          .set({ cartId: null, orderId: newOrder.id })
          .where(eq(items.id, item.id));
      }

      await tx.update(carts).set({ totalCost: 0 }).where(eq(carts.id, cart.id));

      return newOrder;
    });

    if (!order) {
      this.logger.log(
        `Order already processed for Stripe session with id ${sessionId}`,
      );
      return;
    }

    try {
      const user = await this.db.query.users.findFirst({
        where: {
          id: userId,
        },
        columns: {
          email: true,
        },
      });

      if (!user) {
        throw new NotFoundException(
          `User not found for user with id ${userId}`,
        );
      }

      void this.notificationsService
        .sendOrderConfirmationEmail(user.email, order.id)
        .catch((err: unknown) => {
          this.logger.error(
            `Failed to send order confirmation email for order with id ${order.id}: ${getError(err)}`,
          );
        });
    } catch (err: unknown) {
      this.logger.error(getError(err));
      throw err;
    }

    await this.redisService.invalidateCacheByKeys([
      'orders',
      'orders:count',
      'orders:xml',
      `orders:users:${userId}`,
      'carts',
      `carts:${cart.id}`,
      `carts:users:${userId}`,
    ]);
    await this.redisService.deleteKeysByPattern('products*');
  }

  async findAll() {
    const key = 'orders';
    const cachedOrders = await this.redis.get(key);

    if (cachedOrders) {
      return JSON.parse(cachedOrders) as Order[];
    }

    const orders = await this.db.query.orders.findMany();

    await this.redis.setex(
      key,
      REDIS_CACHE_TTL_SECONDS,
      JSON.stringify(orders),
    );

    return orders;
  }

  async findAllAsXML() {
    const key = 'orders:xml';
    const cachedOrders = await this.redis.get(key);

    if (cachedOrders) {
      return cachedOrders;
    }

    const orders = await this.db.query.orders.findMany({
      with: {
        items: {
          with: {
            product: true,
          },
        },
      },
    });
    const builder = new XMLBuilder({
      format: true,
    });
    const xml = builder.build({
      orders: {
        order: orders,
      },
    });

    await this.redis.setex(key, REDIS_CACHE_TTL_SECONDS, xml);

    return xml;
  }

  async findOne(orderId: string) {
    const key = `orders:${orderId}`;
    const cachedOrder = await this.redis.get(key);

    if (cachedOrder) {
      return JSON.parse(cachedOrder) as Order & {
        items: (Item & { product: Product })[];
      };
    }

    const order = await this.db.query.orders.findFirst({
      where: {
        id: orderId,
      },
      with: { items: { with: { product: true } } },
    });

    if (!order) {
      throw new NotFoundException(`Order with id ${orderId} not found`);
    }

    await this.redis.setex(key, REDIS_CACHE_TTL_SECONDS, JSON.stringify(order));

    return order;
  }

  async update(orderId: string, updateOrderDto: UpdateOrderDto) {
    const [updatedOrder] = await this.db
      .update(orders)
      .set(updateOrderDto)
      .where(eq(orders.id, orderId))
      .returning({ id: orders.id, userId: orders.userId });

    if (!updatedOrder) {
      throw new NotFoundException(`Order with id ${orderId} not found`);
    }

    await this.redisService.invalidateCacheByKeys([
      'orders',
      'orders:count',
      'orders:xml',
      `orders:${orderId}`,
      `orders:users:${updatedOrder.userId}`,
    ]);

    return this.db.query.orders.findFirst({
      where: {
        id: orderId,
      },
      with: {
        items: {
          with: {
            product: true,
          },
        },
      },
    });
  }

  async remove(orderId: string) {
    const [deletedOrder] = await this.db
      .delete(orders)
      .where(eq(orders.id, orderId))
      .returning({
        id: orders.id,
        userId: orders.userId,
      });

    if (!deletedOrder) {
      throw new NotFoundException(`Order with id ${orderId} not found`);
    }

    await this.redisService.invalidateCacheByKeys([
      'orders',
      'orders:count',
      'orders:xml',
      `orders:${orderId}`,
      `orders:users:${deletedOrder.userId}`,
    ]);
  }

  async findUserOrders(userId: string) {
    const key = `orders:users:${userId}`;
    const cachedOrders = await this.redis.get(key);

    if (cachedOrders) {
      return JSON.parse(cachedOrders) as (Order & {
        items: (Item & { product: Product })[];
      })[];
    }

    const orders = await this.db.query.orders.findMany({
      where: {
        userId,
      },
      with: {
        items: {
          with: {
            product: true,
          },
        },
      },
    });

    await this.redis.setex(
      key,
      REDIS_CACHE_TTL_SECONDS,
      JSON.stringify(orders),
    );

    return orders;
  }

  async cancelOrder(
    userId: string,
    orderId: string,
  ): Promise<{ status: HttpStatus; message: string }> {
    const order = await this.db.query.orders.findFirst({
      where: {
        id: orderId,
        userId,
      },
      with: {
        items: {
          with: {
            product: true,
          },
        },
      },
    });

    if (!order) {
      throw new NotFoundException(
        `Order with id ${orderId} not found for user with id ${userId}`,
      );
    }

    if (order.status === 'CANCELED') {
      throw new BadRequestException(
        `Order with id ${orderId} has already been cancelled`,
      );
    }

    if (order.status === 'DELIVERED') {
      throw new BadRequestException(
        `Order with id ${orderId} cannot be cancelled as it has already been delivered`,
      );
    }

    const isOrderCancellationExpired =
      order.createdAt.getTime() +
        this.CANCELLATION_TIMELINE_IN_DAYS * 24 * 60 * 60 * 1000 <
      new Date().getTime();
    if (isOrderCancellationExpired) {
      throw new BadRequestException(
        `Order can be cancelled only within ${this.CANCELLATION_TIMELINE_IN_DAYS} days start from the order date.`,
      );
    }

    const result = await this.db.transaction(async (tx) => {
      for (const item of order.items) {
        await tx
          .update(products)
          .set({
            stockQuantity: sql`${products.stockQuantity} + ${item.quantity}`,
          })
          .where(eq(products.id, item.productId));
      }

      await tx
        .update(orders)
        .set({
          status: 'CANCELED',
        })
        .where(eq(orders.id, orderId));

      return {
        status: HttpStatus.OK,
        message: 'Order cancelled successfully',
      };
    });

    await this.redisService.invalidateCacheByKeys([
      'orders',
      'orders:xml',
      `orders:${orderId}`,
      `orders:users:${userId}`,
    ]);
    await this.redisService.deleteKeysByPattern('products*');

    return result;
  }

  async findOrdersCount() {
    const key = 'orders:count';
    const cachedOrdersCount = await this.redis.get(key);

    if (cachedOrdersCount) {
      return JSON.parse(cachedOrdersCount) as {
        ordersCount: number;
      };
    }

    const [result] = await this.db
      .select({ ordersCount: count() })
      .from(orders);

    await this.redis.setex(
      key,
      REDIS_CACHE_TTL_SECONDS,
      JSON.stringify(result),
    );

    return result;
  }
}
