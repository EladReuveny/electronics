import { CurrentUser } from '@app/common/decorators/current-user.decorator';
import { Roles } from '@app/common/decorators/roles.decorator';
import { JwtGuard } from '@app/common/guards/jwt.guard';
import { RolesGuard } from '@app/common/guards/roles.guard';
import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { OrdersService } from './orders.service';

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post('checkout')
  @UseGuards(JwtGuard)
  checkout(
    @CurrentUser('sub') userId: string,
    @Headers('idempotency-key') checkoutAttemptId: string,
    @Body() createOrderDto: CreateOrderDto,
  ) {
    return this.ordersService.checkout(
      userId,
      createOrderDto,
      checkoutAttemptId,
    );
  }

  @Get()
  @UseGuards(JwtGuard, RolesGuard)
  @Roles('ADMIN')
  findAll() {
    return this.ordersService.findAll();
  }

  @Get('xml-format')
  @UseGuards(JwtGuard, RolesGuard)
  @Roles('ADMIN')
  findAllAsXML() {
    return this.ordersService.findAllAsXML();
  }

  @Get('count')
  findOrdersCount() {
    return this.ordersService.findOrdersCount();
  }

  @Get(':orderId')
  @UseGuards(JwtGuard)
  findOne(
    @CurrentUser('sub') userId: string,
    @Param('orderId') orderId: string,
  ) {
    return this.ordersService.findOne(userId, orderId);
  }

  @Patch(':orderId')
  @UseGuards(JwtGuard)
  update(
    @CurrentUser('sub') userId: string,
    @Param('orderId') orderId: string,
    @Body() updateOrderDto: UpdateOrderDto,
  ) {
    return this.ordersService.update(userId, orderId, updateOrderDto);
  }

  @Delete(':orderId')
  @UseGuards(JwtGuard, RolesGuard)
  @Roles('ADMIN')
  remove(@Param('orderId') orderId: string) {
    return this.ordersService.remove(orderId);
  }

  @Patch(':orderId/cancel')
  @UseGuards(JwtGuard)
  cancelOrder(
    @CurrentUser('sub') userId: string,
    @Param('orderId') orderId: string,
  ) {
    return this.ordersService.cancelOrder(userId, orderId);
  }
}
