import { getError } from '@app/common/utils/utils';
import { RABBITMQ_CONSTANTS } from '@app/infrastructure/rabbitmq/rabbitmq.constants';
import { RABBITMQ_CLIENT } from '@app/infrastructure/rabbitmq/rabbitmq.provider';
import { Inject, Injectable } from '@nestjs/common';
import { Logger } from 'pino-nestjs';
import Connection, { AsyncMessage, ConsumerStatus } from 'rabbitmq-client';
import Stripe from 'stripe';
import { OrdersService } from './orders.service';

@Injectable()
export class OrdersSubscriber {
  constructor(
    @Inject(RABBITMQ_CLIENT) private readonly rabbitmq: Connection,
    private readonly logger: Logger,
    private readonly ordersService: OrdersService,
  ) {
    const sub = this.rabbitmq.createConsumer(
      {
        queue: RABBITMQ_CONSTANTS.ORDERS.QUEUE,
        queueOptions: {
          durable: true,
        },
        qos: {
          prefetchCount: 2,
        },
        exchanges: [
          {
            exchange: RABBITMQ_CONSTANTS.EXCHANGE,
            type: 'topic',
            durable: true,
          },
        ],
        queueBindings: [
          {
            exchange: RABBITMQ_CONSTANTS.EXCHANGE,
            routingKey: RABBITMQ_CONSTANTS.ORDERS.TOPICS.ALL,
          },
        ],
      },
      async (msg: AsyncMessage) => await this.handleMessage(msg),
    );

    sub.on('error', (err: unknown) =>
      this.logger.error(`RabbitMQ consumer error: ${getError(err)}`),
    );
  }

  private async handleMessage(message: AsyncMessage): Promise<ConsumerStatus> {
    const payload: unknown = message.body;

    try {
      switch (message.routingKey) {
        case RABBITMQ_CONSTANTS.ORDERS.TOPICS.EVENT_PATTERN
          .CREATE_ORDER_FROM_STRIPE_SESSION:
          await this.ordersService.createOrderFromStripeSession(
            payload as Stripe.Checkout.Session,
          );
          break;
        default:
          this.logger.warn(`Unknown routing key: ${message.routingKey}`);
          return ConsumerStatus.DROP;
      }

      return ConsumerStatus.ACK;
    } catch (err) {
      this.logger.error(`Failed to handle message: ${getError(err)}`);
      return ConsumerStatus.DROP;
    }
  }
}
