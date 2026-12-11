import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  MONGODB_URI: z.string().optional().default(''),
  USE_IN_MEMORY_DB: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
  JWT_SECRET: z.string().min(16).default('dev-only-jwt-secret-change-in-production-32ch'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(16)
    .default('dev-only-refresh-secret-change-in-production-32ch'),
  JWT_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  CLIENT_URL: z.string().default('http://localhost:3000'),
  FRONTEND_URL: z.string().default('http://localhost:3000'),
  EMAIL_HOST: z.string().optional().default(''),
  EMAIL_PORT: z.coerce.number().int().optional().default(587),
  EMAIL_USER: z.string().optional().default(''),
  EMAIL_PASSWORD: z.string().optional().default(''),
  EMAIL_FROM: z.string().optional().default('EventFlow <no-reply@eventflow.local>'),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
  CLOUDINARY_API_KEY: z.string().optional().default(''),
  CLOUDINARY_API_SECRET: z.string().optional().default(''),
  ADMIN_EMAIL: z.string().email().optional().default('admin@eventflow.local'),
  ADMIN_PASSWORD: z.string().optional().default(''),
  ADMIN_NAME: z.string().optional().default('Platform Super Admin'),
  REQUIRE_EMAIL_VERIFICATION: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900000),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(300),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const data = parsed.data;

if (data.NODE_ENV === 'production') {
  const missing: string[] = [];
  if (!data.MONGODB_URI && !data.USE_IN_MEMORY_DB) missing.push('MONGODB_URI');
  if (data.JWT_SECRET.startsWith('dev-only-')) missing.push('JWT_SECRET');
  if (data.JWT_REFRESH_SECRET.startsWith('dev-only-')) missing.push('JWT_REFRESH_SECRET');
  if (missing.length > 0) {
    console.error(`Missing required production environment variables: ${missing.join(', ')}`);
    process.exit(1);
  }
}

export const env = {
  ...data,
  isCloudinaryConfigured: Boolean(
    data.CLOUDINARY_CLOUD_NAME && data.CLOUDINARY_API_KEY && data.CLOUDINARY_API_SECRET
  ),
  isEmailConfigured: Boolean(data.EMAIL_HOST && data.EMAIL_USER && data.EMAIL_PASSWORD),
};
