import 'dotenv/config';
import { z } from 'zod';

const commaSeparated = <T extends z.ZodTypeAny>(item: T) => z.string().transform((value, context) => {
  const values = value.split(',').map((entry) => entry.trim()).filter(Boolean);
  const parsed = values.map((entry) => item.safeParse(entry));
  const invalid = parsed.find((result) => !result.success);
  if (invalid && !invalid.success) {
    context.addIssue({ code: z.ZodIssueCode.custom, message: `Invalid comma-separated value: ${invalid.error.message}` });
    return z.NEVER;
  }
  return parsed.map((result) => (result as z.SafeParseSuccess<z.output<T>>).data);
});

const boolean = z.enum(['true', 'false']).transform((value) => value === 'true');
const origin = z.string().url();
const mimeType = z.enum(['image/jpeg', 'image/png', 'image/webp']);
const fileExtension = z.enum(['jpg', 'jpeg', 'png', 'webp']);

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z.string().url(),

  ACCESS_TOKEN_SECRET: z.string().min(32),
  REFRESH_TOKEN_SECRET: z.string().min(32),
  ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  REFRESH_TOKEN_TTL_SECONDS: z.coerce.number().int().positive().default(2_592_000),
  CORS_ORIGINS: commaSeparated(origin).default(''),

  // The API uses the internal endpoint; signed URLs use the mobile-reachable public endpoint.
  MINIO_ENDPOINT: z.string().url(),
  MINIO_PUBLIC_ENDPOINT: z.string().url(),
  MINIO_PORT: z.coerce.number().int().min(1).max(65535).default(9000),
  MINIO_USE_SSL: boolean.default('false'),
  MINIO_FORCE_PATH_STYLE: boolean.default('true'),
  MINIO_REGION: z.string().min(1).default('us-east-1'),
  MINIO_ROOT_USER: z.string().min(3),
  MINIO_ROOT_PASSWORD: z.string().min(8),
  MINIO_BUCKET: z.string().regex(/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/),
  MINIO_SIGNED_URL_TTL_SECONDS: z.coerce.number().int().min(60).max(3_600).default(900),
  MINIO_REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().max(120_000).default(10_000),

  UPLOAD_MAX_BYTES: z.coerce.number().int().min(1).max(20 * 1024 * 1024).default(20 * 1024 * 1024),
  UPLOAD_MAX_PHOTOS_PER_GARMENT: z.coerce.number().int().min(1).max(20).default(8),
  UPLOAD_ALLOWED_MIME_TYPES: commaSeparated(mimeType).default('image/jpeg,image/png,image/webp'),
  UPLOAD_ALLOWED_EXTENSIONS: commaSeparated(fileExtension).default('jpg,jpeg,png,webp'),

  WEATHER_BASE_URL: z.string().url().default('https://api.open-meteo.com/v1'),
  WEATHER_TIMEOUT_MS: z.coerce.number().int().min(100).max(30_000).default(5_000),
  WEATHER_CACHE_TTL_SECONDS: z.coerce.number().int().min(0).max(86_400).default(900),
  WEATHER_RATE_LIMIT_PER_MINUTE: z.coerce.number().int().min(1).max(600).default(60),
});

export const env = envSchema.parse(process.env);
export type Env = z.infer<typeof envSchema>;
