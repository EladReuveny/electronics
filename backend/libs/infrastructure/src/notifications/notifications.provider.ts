import { Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as Nodemailer from 'nodemailer';

export const NOTIFICATION_CLIENT = 'NOTIFICATION_CLIENT';

export const NodeMailerProvider: Provider = {
  provide: NOTIFICATION_CLIENT,
  inject: [ConfigService],
  useFactory: (configService: ConfigService) =>
    Nodemailer.createTransport({
      host: configService.getOrThrow<string>('SMTP_HOST'),
      port: configService.getOrThrow<number>('SMTP_PORT'),
      auth: {
        user: configService.getOrThrow<string>('SMTP_USER'),
        pass: configService.getOrThrow<string>('SMTP_PASSWORD'),
      },
      from: {
        address: configService.getOrThrow<string>('SMTP_FROM'),
        name: configService.getOrThrow<string>('SMTP_FROM_NAME'),
      },
    }),
};
