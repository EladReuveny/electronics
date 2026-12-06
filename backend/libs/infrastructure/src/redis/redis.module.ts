import { Global, Module } from '@nestjs/common';
import { RedisService } from './redis.service';
import { REDIS_CLIENT, RedisProvider } from './redis.provider';

@Global()
@Module({
  imports: [],
  providers: [RedisProvider, RedisService],
  controllers: [],
  exports: [REDIS_CLIENT, RedisService],
})
export class RedisModule {}
