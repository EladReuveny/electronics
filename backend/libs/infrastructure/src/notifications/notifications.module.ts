import { Global, Module } from '@nestjs/common';
import { NOTIFICATION_CLIENT, ResendProvider } from './notifications.provider';
import { NotificationsService } from './notifications.service';
import { NotificationsSubscriber } from './notifications.subscriber';

@Global()
@Module({
  providers: [NotificationsService, ResendProvider, NotificationsSubscriber],
  exports: [NotificationsService, NOTIFICATION_CLIENT],
})
export class NotificationsModule {}
