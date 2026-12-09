import { BadGatewayException, Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Logger } from 'pino-nestjs';
import { Resend } from 'resend';
import { JwtPayload } from '../../../../src/auth/types/auth.types';
import { User } from '../db/schema.types';
import { NOTIFICATION_CLIENT } from './notifications.provider';
import { getError } from '@app/common/utils/utils';

@Injectable()
export class NotificationsService {
  constructor(
    @Inject(NOTIFICATION_CLIENT)
    private readonly resend: Resend,
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
    private readonly logger: Logger,
  ) {}

  async sendWelcomeEmail(email: string) {
    try {
      const { error } = await this.resend.emails.send({
        from: this.configService.getOrThrow<string>('SMTP_FROM'),
        to: email,
        subject: 'Welcome to Electronics 🎉',
        html: `
          <div>
            <h1>Welcome to Electronics</h1>
            <p>Thank you for signing up with Electronics. We're excited to have you join our platform.</p>
            <p>Best regards,<br>The Electronics Team</p>
          </div>
        `,
      });

      if (error) {
        throw new Error(error.message);
      }
    } catch (err: unknown) {
      this.logger.error({ err, email }, 'Failed to send welcome email');
      throw new BadGatewayException('Failed to send welcome email');
    }
  }

  async sendOrderConfirmationEmail(email: string, orderId: string) {
    const viewOrderUrl = `${this.configService.getOrThrow<string>('FRONTEND_URL')}/orders/${orderId}`;

    try {
      const { error } = await this.resend.emails.send({
        from: this.configService.getOrThrow<string>('SMTP_FROM'),
        to: email,
        subject: 'Order Confirmation 🎉',
        html: `
        <div>
          <h1>Order Confirmation</h1>
          <p>Thank you for your order. Your order has been confirmed.</p>
          <p>Order ID: ${orderId}</p>
          <p>View your order details here: <a href="${viewOrderUrl}">View Order</a></p>
          <p>Best regards,<br>The Electronics Team</p>
        </div>
      `,
      });

      if (error) {
        throw new Error(error.message);
      }
    } catch (err: unknown) {
      this.logger.error(
        { err, email },
        'Failed to send order confirmation email',
      );
      throw new BadGatewayException('Failed to send order confirmation email');
    }
  }

  async sendPasswordResetEmail(user: User) {
    const systemSecret = this.configService.getOrThrow<string>('JWT_SECRET');
    const dynamicSecret = `${systemSecret}-${user.password}`;

    const token = this.jwtService.sign<JwtPayload & { action: string }>(
      { sub: user.id, role: user.role, action: 'reset-password' },
      { expiresIn: '15m', secret: dynamicSecret },
    );

    const resetUrl = `${this.configService.getOrThrow<string>('FRONTEND_URL')}/reset-password?token=${token}`;

    try {
      const { error } = await this.resend.emails.send({
        from: this.configService.getOrThrow<string>('SMTP_FROM'),
        to: user.email,
        subject: 'Password Reset 🔑',
        html: `
        <div>
          <h1>Password Reset</h1>
          <p>Click the link below to reset your password:</p>
          <a href="${resetUrl}">Reset Password</a>
          <p>*** This link will expire in 15 minutes. ***</p>
        </div>
      `,
      });

      if (error) {
        throw new Error(error.message);
      }
    } catch (err: unknown) {
      this.logger.error(
        `Failed to send password reset email to ${user.email}: ${getError(err)}`,
      );
      throw new BadGatewayException('Failed to send password reset email');
    }
  }
}
