import { getError } from '@app/common/utils/utils';
import {
  BadGatewayException,
  BadRequestException,
  Inject,
  Injectable,
  RawBodyRequest,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { Logger } from 'pino-nestjs';
import { type Publisher } from 'rabbitmq-client';
import Stripe from 'stripe';
import { CreateOrderDto } from '../../../../src/orders/dto/create-order.dto';
import { Cart, Item, Product, User } from '../db/schema.types';
import { RABBITMQ_PUBLISHER } from '../rabbitmq/rabbitmq-publisher.provider';
import { RABBITMQ_CONSTANTS } from '../rabbitmq/rabbitmq.constants';
import { STRIPE_CLIENT } from './providers/stripe.provider';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly configService: ConfigService,
    private readonly logger: Logger,
    @Inject(STRIPE_CLIENT) private readonly stripe: Stripe,
    @Inject(RABBITMQ_PUBLISHER) private readonly pub: Publisher,
  ) {}

  async createStripeCheckoutSession({
    user,
    cart,
    checkoutAttemptId,
    createOrderDto,
  }: {
    user: Pick<User, 'id' | 'email'>;
    cart: Cart & { items: (Item & { product: Product | null })[] };
    checkoutAttemptId: string;
    createOrderDto: CreateOrderDto;
  }): Promise<Stripe.Response<Stripe.Checkout.Session>> {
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
            userId: user.id,
            shippingAddress: createOrderDto.shippingAddress,
          },
          success_url: `${this.configService.getOrThrow<string>('FRONTEND_URL')}/orders?success=true&sessionId={CHECKOUT_SESSION_ID}`,
          cancel_url: `${this.configService.getOrThrow<string>('FRONTEND_URL')}/cart?cancelled=true`,
        },
        {
          idempotencyKey: `checkout:${checkoutAttemptId}`,
        },
      );

      return session;
    } catch (err: unknown) {
      this.logger.error(err);
      throw new BadGatewayException('Unable to create checkout session');
    }
  }

  async handleStripeWebhook(req: RawBodyRequest<Request>) {
    const signature = req.headers['stripe-signature'] as string;

    if (!signature || !req.rawBody) {
      throw new BadRequestException('Missing Stripe signature or raw body');
    }

    let event: Stripe.Event;
    const stripeWebhookSecret = this.configService.getOrThrow<string>(
      'STRIPE_WEBHOOK_SECRET',
    );
    try {
      event = this.stripe.webhooks.constructEvent(
        req.rawBody,
        signature,
        stripeWebhookSecret,
      );
    } catch (err: unknown) {
      const error = getError(err);
      this.logger.error(`Stripe Webhook Error: ${error}`);
      throw new BadRequestException(`Stripe Webhook Error: ${error}`);
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;

      await this.pub.send(
        {
          exchange: RABBITMQ_CONSTANTS.EXCHANGE,
          routingKey:
            RABBITMQ_CONSTANTS.ORDERS.TOPICS.EVENT_PATTERN
              .CREATE_ORDER_FROM_STRIPE_SESSION,
          durable: true,
        },
        session,
      );
    }

    return {
      message: 'Successfully paid',
    };
  }
}
