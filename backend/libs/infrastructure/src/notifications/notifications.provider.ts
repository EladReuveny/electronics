import { Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

export const NOTIFICATION_CLIENT = 'NOTIFICATION_CLIENT';

export const ResendProvider: Provider = {
  provide: NOTIFICATION_CLIENT,
  inject: [ConfigService],
  useFactory: (configService: ConfigService) =>
    new Resend(configService.getOrThrow<string>('RESEND_API_KEY')),
};
