import { getError } from '@app/common/utils/utils';
import { Inject, Injectable } from '@nestjs/common';
import { Logger } from 'pino-nestjs';
import { AsyncMessage, Connection, ConsumerStatus } from 'rabbitmq-client';
import { User } from '../db/schema.types';
import { RABBITMQ_CONSTANTS } from '../rabbitmq/rabbitmq.constants';
import { RABBITMQ_CLIENT } from '../rabbitmq/rabbitmq.provider';
import { NotificationsService } from './notifications.service';

@Injectable()
export class NotificationsSubscriber {
  constructor(
    @Inject(RABBITMQ_CLIENT) private readonly rabbitmq: Connection,
    private readonly logger: Logger,
    private readonly notificationsService: NotificationsService,
  ) {
    const sub = this.rabbitmq.createConsumer(
      {
        queue: RABBITMQ_CONSTANTS.NOTIFICATIONS.QUEUE,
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
            routingKey: RABBITMQ_CONSTANTS.NOTIFICATIONS.TOPICS.ALL,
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
        case RABBITMQ_CONSTANTS.NOTIFICATIONS.TOPICS.EVENT_PATTERN
          .SEND_WELCOME_EMAIL:
          await this.notificationsService.sendWelcomeEmail(
            (payload as { email: string }).email,
          );
          this.logger.log(
            `Queued welcome email to: ${(payload as { email: string }).email}`,
          );
          break;

        case RABBITMQ_CONSTANTS.NOTIFICATIONS.TOPICS.EVENT_PATTERN
          .SEND_ORDER_CONFIRMATION_EMAIL:
          await this.notificationsService.sendOrderConfirmationEmail(
            (payload as { email: string; orderId: string }).email,
            (payload as { email: string; orderId: string }).orderId,
          );
          this.logger.log(
            `Queued order confirmation email to: ${(payload as { email: string; orderId: string }).email}`,
          );
          break;

        case RABBITMQ_CONSTANTS.NOTIFICATIONS.TOPICS.EVENT_PATTERN
          .SEND_PASSWORD_RESET_EMAIL:
          await this.notificationsService.sendPasswordResetEmail(
            payload as User,
          );
          this.logger.log(
            `Queued password reset email to: ${(payload as User).email}`,
          );
          break;

        default:
          this.logger.warn(`Unknown routing key: ${message.routingKey}`);
          return ConsumerStatus.DROP;
      }

      return ConsumerStatus.ACK;
    } catch (err: unknown) {
      this.logger.error(`Failed to handle message: ${getError(err)}`);
      return ConsumerStatus.DROP;
    }
  }
}
