import { PaymentsModule } from '@app/infrastructure/payments/payments.module';
import { forwardRef, Module } from '@nestjs/common';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { OrdersSubscriber } from './orders.subscriber';

@Module({
  imports: [forwardRef(() => PaymentsModule)],
  controllers: [OrdersController],
  providers: [OrdersService, OrdersSubscriber],
  exports: [OrdersService],
})
export class OrdersModule {}
