import { Global, Module } from '@nestjs/common';
import {
  NodeMailerProvider,
  NOTIFICATION_CLIENT,
} from './notifications.provider';
import { NotificationsService } from './notifications.service';
import { NotificationsSubscriber } from './notifications.subscriber';

@Global()
@Module({
  providers: [
    NotificationsService,
    NodeMailerProvider,
    NotificationsSubscriber,
  ],
  exports: [NotificationsService, NOTIFICATION_CLIENT],
})
export class NotificationsModule {}
