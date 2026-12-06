import { Provider } from '@nestjs/common';
import Connection from 'rabbitmq-client';
import { RABBITMQ_CONSTANTS } from './rabbitmq.constants';
import { RABBITMQ_CLIENT } from './rabbitmq.provider';

export const RABBITMQ_PUBLISHER = 'RABBITMQ_PUBLISHER';

export const RabbitmqPublisherProvider: Provider = {
  provide: RABBITMQ_PUBLISHER,
  inject: [RABBITMQ_CLIENT],
  useFactory: (rabbitmq: Connection) =>
    rabbitmq.createPublisher({
      confirm: true,
      exchanges: [
        { exchange: RABBITMQ_CONSTANTS.EXCHANGE, type: 'topic', durable: true },
      ],
    }),
};
