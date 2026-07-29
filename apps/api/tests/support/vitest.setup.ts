/**
 * Loaded by Vitest before test modules import the ESM configuration singleton.
 * These syntactically valid values never point to local infrastructure.
 */
Object.assign(process.env, {
  NODE_ENV: 'test',
  DATABASE_URL: 'postgresql://test_user:test_password@db.test-project.supabase.co:5432/postgres?sslmode=require',
  ACCESS_TOKEN_SECRET: 'test-access-token-secret-at-least-thirty-two-characters',
  REFRESH_TOKEN_SECRET: 'test-refresh-token-secret-at-least-thirty-two-characters',
  ACCESS_TOKEN_TTL_SECONDS: '900',
  REFRESH_TOKEN_TTL_SECONDS: '3600',
  CORS_ORIGINS: 'https://mobile.test.example',
  MINIO_ENDPOINT: 'https://minio-internal.test.example:9000',
  MINIO_PUBLIC_ENDPOINT: 'https://minio-public.test.example:9000',
  MINIO_PORT: '9000',
  MINIO_USE_SSL: 'true',
  MINIO_FORCE_PATH_STYLE: 'true',
  MINIO_REGION: 'us-east-1',
  MINIO_ROOT_USER: 'test-minio-user',
  MINIO_ROOT_PASSWORD: 'test-minio-password',
  MINIO_BUCKET: 'dressing-test',
  MINIO_SIGNED_URL_TTL_SECONDS: '900',
  MINIO_REQUEST_TIMEOUT_MS: '1000',
  UPLOAD_MAX_BYTES: '20971520',
  UPLOAD_MAX_PHOTOS_PER_GARMENT: '8',
  UPLOAD_ALLOWED_MIME_TYPES: 'image/jpeg,image/png,image/webp',
  UPLOAD_ALLOWED_EXTENSIONS: 'jpg,jpeg,png,webp',
  WEATHER_BASE_URL: 'https://weather.test.example/v1',
  WEATHER_TIMEOUT_MS: '1000',
  WEATHER_CACHE_TTL_SECONDS: '60',
  WEATHER_RATE_LIMIT_PER_MINUTE: '10',
});
