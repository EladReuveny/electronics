import { forwardRef, Module } from '@nestjs/common';
import { OrdersModule } from '../../../../src/orders/orders.module';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { STRIPE_CLIENT, StripeProvider } from './providers/stripe.provider';

@Module({
  imports: [forwardRef(() => OrdersModule)],
  providers: [StripeProvider, PaymentsService],
  controllers: [PaymentsController],
  exports: [STRIPE_CLIENT, PaymentsService],
})
export class PaymentsModule {}
