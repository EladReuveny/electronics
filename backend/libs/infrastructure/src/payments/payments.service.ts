import { getError } from '@app/common/utils/utils';
import {
  BadRequestException,
  Inject,
  Injectable,
  RawBodyRequest,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { Logger } from 'pino-nestjs';
import Stripe from 'stripe';
import { OrdersService } from '../../../../src/orders/orders.service';
import { STRIPE_CLIENT } from './providers/stripe.provider';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly configService: ConfigService,
    private readonly logger: Logger,
    @Inject(STRIPE_CLIENT) private readonly stripe: Stripe,
    private readonly ordersService: OrdersService,
  ) {}

  async handleStripeWebhook(req: RawBodyRequest<Request>) {
    const signature = req.headers['stripe-signature'] as string;

    if (!signature || !req.rawBody) {
      throw new BadRequestException('Missing Stripe signature or raw body');
    }

    let event: Stripe.Event;
    const stripeWebhookSecret = this.configService.getOrThrow<string>(
      'STRIPE_WEBHOOK_SECRET',
    );
    try {
      event = this.stripe.webhooks.constructEvent(
        req.rawBody,
        signature,
        stripeWebhookSecret,
      );
    } catch (err: unknown) {
      const error = getError(err);
      this.logger.error(`Stripe Webhook Error: ${error}`);
      throw new BadRequestException(`Stripe Webhook Error: ${error}`);
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;

      await this.ordersService.handleStripeWebhook(session);
    }

    return {
      message: 'Successfully paid',
    };
  }
}
