import {
  Controller,
  Inject,
  Post,
  type RawBodyRequest,
  Req,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { Logger } from 'pino-nestjs';
import Stripe from 'stripe';
import { PaymentsService } from './payments.service';
import { STRIPE_CLIENT } from './providers/stripe.provider';

@Controller('payments')
export class PaymentsController {
  constructor(
    private readonly configService: ConfigService,
    private readonly logger: Logger,
    @Inject(STRIPE_CLIENT) private readonly stripe: Stripe,
    private readonly paymentsService: PaymentsService,
  ) {}

  @Post('stripe/webhook')
  async handleStripeWebhook(@Req() req: RawBodyRequest<Request>) {
    return this.paymentsService.handleStripeWebhook(req);
  }
}
