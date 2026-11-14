import Redis from 'ioredis';
import { env } from './env';
import { logger } from '../utils/logger';

let redisClient: Redis | null = null;

export const connectRedis = (): Redis => {
  if (redisClient) {
    return redisClient;
  }

  redisClient = new Redis(env.REDIS_URL, {
    password: env.REDIS_PASSWORD || undefined,
    maxRetriesPerRequest: 3,
    retryStrategy: (times: number) => {
      if (times > 10) {
        logger.error('Redis: max retry attempts reached');
        return null;
      }
      return Math.min(times * 200, 5000);
    },
    lazyConnect: false,
  });

  redisClient.on('connect', () => {
    logger.info('✅ Redis connected');
  });

  redisClient.on('error', (error) => {
    logger.error('Redis connection error:', error);
  });

  redisClient.on('close', () => {
    logger.warn('Redis connection closed');
  });

  redisClient.on('reconnecting', () => {
    logger.info('Redis reconnecting...');
  });

  return redisClient;
};

export const getRedisClient = (): Redis | null => redisClient;

export const disconnectRedis = async (): Promise<void> => {
  if (redisClient) {
    await redisClient.quit();
    logger.info('Redis disconnected gracefully');
    redisClient = null;
  }
};

export const cacheGet = async (key: string): Promise<string | null> => {
  if (!redisClient) return null;
  return redisClient.get(key);
};

export const cacheSet = async (
  key: string,
  value: string,
  ttlSeconds?: number
): Promise<void> => {
  if (!redisClient) return;
  if (ttlSeconds) {
    await redisClient.setex(key, ttlSeconds, value);
  } else {
    await redisClient.set(key, value);
  }
};

export const cacheDel = async (key: string): Promise<void> => {
  if (!redisClient) return;
  await redisClient.del(key);
};
