import { forwardRef, Module } from '@nestjs/common';
import { OrdersModule } from '../../../../src/orders/orders.module';
import { PaymentsController } from './payments.controller';
import { STRIPE_CLIENT, StripeProvider } from './providers/stripe.provider';
import { PaymentsService } from './payments.service';

@Module({
  imports: [forwardRef(() => OrdersModule)],
  providers: [StripeProvider, PaymentsService],
  controllers: [PaymentsController],
  exports: [STRIPE_CLIENT],
})
export class PaymentsModule {}
