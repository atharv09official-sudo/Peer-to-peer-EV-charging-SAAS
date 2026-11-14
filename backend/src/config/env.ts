import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().default('5000').transform(Number),
  API_PREFIX: z.string().default('/api/v1'),

  MONGODB_URI: z.string().min(1, 'MongoDB URI is required'),
  MONGODB_TEST_URI: z.string().optional(),

  JWT_SECRET: z.string().min(10, 'JWT secret must be at least 10 characters'),
  JWT_REFRESH_SECRET: z.string().min(10, 'JWT refresh secret must be at least 10 characters'),
  JWT_EXPIRES_IN: z.string().default('1h'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),

  RAZORPAY_KEY_ID: z.string().min(1, 'Razorpay key ID is required'),
  RAZORPAY_KEY_SECRET: z.string().min(1, 'Razorpay key secret is required'),
  RAZORPAY_WEBHOOK_SECRET: z.string().default(''),

  MQTT_BROKER_URL: z.string().default('mqtt://localhost:1883'),
  MQTT_USERNAME: z.string().default(''),
  MQTT_PASSWORD: z.string().default(''),
  MQTT_CLIENT_ID: z.string().default('chargeshare-backend'),

  REDIS_URL: z.string().default('redis://localhost:6379'),
  REDIS_PASSWORD: z.string().default(''),

  CORS_ORIGIN: z.string().default('http://localhost:3000'),

  RATE_LIMIT_WINDOW_MS: z.string().default('900000').transform(Number),
  RATE_LIMIT_MAX_REQUESTS: z.string().default('100').transform(Number),

  MAX_FILE_SIZE: z.string().default('5242880').transform(Number),
  UPLOAD_DIR: z.string().default('uploads'),

  LOG_LEVEL: z.string().default('debug'),
  LOG_FILE: z.string().default('logs/app.log'),

  PLATFORM_COMMISSION_PERCENT: z.string().default('10').transform(Number),
  SESSION_TIMEOUT_MINUTES: z.string().default('480').transform(Number),
  MAX_BOOKING_HOURS: z.string().default('24').transform(Number),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:');
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export type Env = z.infer<typeof envSchema>;
