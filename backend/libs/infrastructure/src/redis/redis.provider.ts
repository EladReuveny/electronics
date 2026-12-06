import { Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { Logger } from 'pino-nestjs';

export const REDIS_CLIENT = 'REDIS_CLIENT';
export const REDIS_CACHE_TTL_SECONDS = 60 * 10; // 10 minutes

export const RedisProvider: Provider = {
  provide: REDIS_CLIENT,
  inject: [ConfigService, Logger],
  useFactory: (configService: ConfigService, logger: Logger) => {
    const redis = new Redis(configService.getOrThrow<string>('REDIS_URL'));

    redis.on('connect', () => {
      logger.log('Connected to Redis');
    });

    redis.on('disconnect', () => {
      logger.log('Disconnected from Redis');
    });

    redis.on('error', (err) => {
      logger.error(`Redis error: ${err}`);
    });

    return redis;
  },
};
