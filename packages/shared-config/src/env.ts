import { z } from 'zod';

const booleanFromString = z
  .union([z.boolean(), z.string()])
  .transform((val) => {
    if (typeof val === 'boolean') return val;
    return val === 'true' || val === '1';
  });

export const apiEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  APP_NAME: z.string().default('Avataar'),
  APP_URL: z.string().url().default('http://localhost:5173'),
  API_URL: z.string().url().default('http://localhost:5000'),
  PUBLIC_SITE_URL: z.string().url().default('http://localhost:5173'),
  API_PREFIX: z.string().default('/api/v1'),
  MONGODB_URI: z.string().min(1),
  MONGODB_TEST_URI: z.string().min(1).optional(),
  REDIS_URL: z.string().min(1),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_REFRESH_EXPIRES_IN: z.string().default('30d'),
  COOKIE_DOMAIN: z.string().default('localhost'),
  COOKIE_SECURE: booleanFromString.default(false),
  COOKIE_SAME_SITE: z.enum(['strict', 'lax', 'none']).default('lax'),
  CORS_ALLOWED_ORIGINS: z.string().default('http://localhost:5173'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  REQUEST_BODY_LIMIT: z.string().default('2mb'),
  TRUST_PROXY: booleanFromString.default(false),
  AWS_REGION: z.string().default('ap-south-1'),
  AWS_ACCESS_KEY_ID: z.string().optional(),
  AWS_SECRET_ACCESS_KEY: z.string().optional(),
  AWS_S3_PUBLIC_BUCKET: z.string().default('avataar-public-media'),
  AWS_S3_PRIVATE_BUCKET: z.string().default('avataar-private-documents'),
  AWS_CLOUDFRONT_DOMAIN: z.string().optional(),
  AWS_CLOUDFRONT_DISTRIBUTION_ID: z.string().optional(),
  AWS_SES_FROM_EMAIL: z.string().email().default('no-reply@example.org'),
  AWS_SES_REPLY_TO_EMAIL: z.string().email().default('contact@example.org'),
  AWS_SECRETS_MANAGER_SECRET_NAME: z.string().optional(),
  RAZORPAY_KEY_ID: z.string().default('rzp_test_replace_me'),
  RAZORPAY_KEY_SECRET: z.string().default('replace_me'),
  RAZORPAY_WEBHOOK_SECRET: z.string().default('replace_me'),
  RAZORPAY_DEFAULT_CURRENCY: z.string().default('INR'),
  RAZORPAY_RECEIPT_PREFIX: z.string().default('AVA'),
  RAZORPAY_RECURRING_ENABLED: booleanFromString.default(true),
  WHATSAPP_ENABLED: booleanFromString.default(false),
  WHATSAPP_API_BASE_URL: z.string().default('https://graph.facebook.com'),
  WHATSAPP_API_VERSION: z.string().optional(),
  WHATSAPP_PHONE_NUMBER_ID: z.string().optional(),
  WHATSAPP_BUSINESS_ACCOUNT_ID: z.string().optional(),
  WHATSAPP_ACCESS_TOKEN: z.string().optional(),
  WHATSAPP_WEBHOOK_VERIFY_TOKEN: z.string().optional(),
  WHATSAPP_APP_SECRET: z.string().optional(),
  WHATSAPP_DEFAULT_LANGUAGE: z.string().default('en'),
  QUEUE_PREFIX: z.string().default('avataar'),
  QUEUE_EMAIL_CONCURRENCY: z.coerce.number().int().positive().default(5),
  QUEUE_WHATSAPP_CONCURRENCY: z.coerce.number().int().positive().default(5),
  QUEUE_DOCUMENT_CONCURRENCY: z.coerce.number().int().positive().default(2),
  MAX_PUBLIC_IMAGE_SIZE_MB: z.coerce.number().positive().default(10),
  MAX_PRIVATE_DOCUMENT_SIZE_MB: z.coerce.number().positive().default(20),
  ALLOWED_IMAGE_TYPES: z.string().default('image/jpeg,image/png,image/webp'),
  ALLOWED_DOCUMENT_TYPES: z.string().default('application/pdf,image/jpeg,image/png'),
  SIGNED_URL_EXPIRY_SECONDS: z.coerce.number().int().positive().default(900),
  ENABLE_FILE_CHECKSUM: booleanFromString.default(true),
  ENABLE_MALWARE_SCAN: booleanFromString.default(false),
  MEMBER_ID_PREFIX: z.string().default('AVA-MEM'),
  VOLUNTEER_ID_PREFIX: z.string().default('AVA-VOL'),
  DONATION_RECEIPT_PREFIX: z.string().default('AVA-DON'),
  CERTIFICATE_PREFIX: z.string().default('AVA-CERT'),
  EXPENSE_PREFIX: z.string().default('AVA-EXP'),
  DOCUMENT_VERIFY_BASE_URL: z.string().url().default('http://localhost:5173/verify'),
  DEFAULT_CURRENCY: z.string().default('INR'),
  DEFAULT_TIMEZONE: z.string().default('Asia/Kolkata'),
  DEFAULT_LOCALE: z.string().default('en-IN'),
  DEFAULT_COUNTRY: z.string().default('IN'),
  FINANCIAL_YEAR_START_MONTH: z.coerce.number().int().min(1).max(12).default(4),
  DEFAULT_LANGUAGE: z.string().default('en'),
  SUPPORTED_LANGUAGES: z.string().default('en,hi'),
  ENABLE_SWAGGER: booleanFromString.default(true),
  SWAGGER_ROUTE: z.string().default('/api-docs'),
  ENABLE_AUDIT_LOGS: booleanFromString.default(true),
  ENABLE_TWO_FACTOR_AUTH: booleanFromString.default(true),
  TOTP_ISSUER: z.string().default('Avataar'),
  ENCRYPTION_KEY: z.string().min(32),
  RATE_LIMIT_WINDOW_MINUTES: z.coerce.number().int().positive().default(15),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(200),
  AUTH_RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(20),
  SEED_DATABASE: booleanFromString.default(false),
  SEED_SUPER_ADMIN_NAME: z.string().default('Avataar Super Admin'),
  SEED_SUPER_ADMIN_EMAIL: z.string().email().default('admin@example.org'),
  SEED_SUPER_ADMIN_PASSWORD: z.string().min(8).default('ReplaceImmediately123!'),
  SEED_DEMO_DATA: booleanFromString.default(false),
});

export type ApiEnv = z.infer<typeof apiEnvSchema>;

export function parseApiEnv(env: NodeJS.ProcessEnv): ApiEnv {
  const result = apiEnvSchema.safeParse(env);
  if (!result.success) {
    const formatted = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid API environment configuration:\n${formatted}`);
  }
  return result.data;
}

export const webEnvSchema = z.object({
  VITE_APP_NAME: z.string().default('Avataar'),
  VITE_APP_ENV: z.enum(['development', 'test', 'production']).default('development'),
  VITE_API_BASE_URL: z.string().url().default('http://localhost:5000/api/v1'),
  VITE_SOCKET_URL: z.string().url().default('http://localhost:5000'),
  VITE_PUBLIC_SITE_URL: z.string().url().default('http://localhost:5173'),
  VITE_RAZORPAY_KEY_ID: z.string().default('rzp_test_replace_me'),
  VITE_DEFAULT_LANGUAGE: z.string().default('en'),
  VITE_SUPPORTED_LANGUAGES: z.string().default('en,hi'),
  VITE_ENABLE_BENEFICIARY_PORTAL: z.string().default('false'),
  VITE_ENABLE_TWO_FACTOR_AUTH: z.string().default('true'),
  VITE_ENABLE_WHATSAPP_NOTIFICATIONS: z.string().default('true'),
  VITE_ENABLE_RECURRING_DONATIONS: z.string().default('true'),
  VITE_SENTRY_DSN: z.string().optional(),
});

export type WebEnv = z.infer<typeof webEnvSchema>;
