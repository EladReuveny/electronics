import { Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Logger } from 'pino-nestjs';
import { Connection } from 'rabbitmq-client';

export const RABBITMQ_CLIENT = 'RABBITMQ_CLIENT';

export const RabbitmqProvider: Provider = {
  provide: RABBITMQ_CLIENT,
  inject: [ConfigService, Logger],
  useFactory: (configService: ConfigService, logger: Logger) => {
    const rabbitmq = new Connection({
      url: configService.getOrThrow<string>('RABBITMQ_URL'),
    });

    rabbitmq.on('connection', () => {
      logger.log('Connected to RabbitMQ');
    });

    rabbitmq.on('error', (err: unknown) => {
      logger.error(
        `RabbitMQ error: ${err instanceof Error ? err.message : new Error(String(err)).message}`,
      );
    });

    return rabbitmq;
  },
};
