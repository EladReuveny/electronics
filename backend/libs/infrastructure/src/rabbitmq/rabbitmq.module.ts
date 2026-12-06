import { Global, Module } from '@nestjs/common';
import {
  RABBITMQ_PUBLISHER,
  RabbitmqPublisherProvider,
} from './rabbitmq-publisher.provider';
import { RABBITMQ_CLIENT, RabbitmqProvider } from './rabbitmq.provider';

@Global()
@Module({
  imports: [],
  providers: [RabbitmqProvider, RabbitmqPublisherProvider],
  exports: [RABBITMQ_CLIENT, RABBITMQ_PUBLISHER],
})
export class RabbitmqModule {}
