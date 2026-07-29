import cors from 'cors';
import express, { Router, type RequestHandler, type Router as RouterType } from 'express';
import helmet from 'helmet';
import { z } from 'zod';

import { env, type Env } from './config/env.js';
import { prisma } from './infrastructure/database/prisma.js';
import { MinioStorage, type ObjectStorage } from './infrastructure/storage/minio.js';
import { WeatherClient, type Weather, type WeatherCoordinates, type WeatherProvider } from './infrastructure/weather/index.js';
import { authenticate } from './middleware/authentication.js';
import { AuthService, createAuthRouter, PrismaAuthRepository } from './modules/auth/index.js';
import { FavoritesService, createFavoritesRouter, createPrismaFavoritesRepository } from './modules/favorites/index.js';
import { GarmentPhotosService, createGarmentPhotosRouter, PrismaGarmentPhotoRepository } from './modules/garment-photos/index.js';
import { GarmentsService, createGarmentsRouter, PrismaGarmentRepository } from './modules/garments/index.js';
import { createHealthRouter, type HealthOptions } from './modules/health/index.js';
import { OutfitsService, createOutfitsRouter, createPrismaOutfitRepository } from './modules/outfits/index.js';
import { ProfileService, createProfileRouter, PrismaProfileRepository } from './modules/profiles/index.js';
import { RecommendationService, createRecommendationRouter } from './modules/recommendations/index.js';
import { SharingService, createPrismaSharingRepository, createSharingRouter } from './modules/sharing/index.js';
import { asyncHandler, errorHandler, notFoundHandler, requestId } from './shared/http.js';
import { registerOpenApi } from './openapi/index.js';

type Prisma = typeof prisma;
type RuntimeEnv = Pick<Env,
  | 'NODE_ENV' | 'CORS_ORIGINS'
  | 'MINIO_ENDPOINT' | 'MINIO_PUBLIC_ENDPOINT' | 'MINIO_PORT' | 'MINIO_USE_SSL' | 'MINIO_FORCE_PATH_STYLE' | 'MINIO_REGION' | 'MINIO_BUCKET' | 'MINIO_SIGNED_URL_TTL_SECONDS' | 'MINIO_REQUEST_TIMEOUT_MS'
  | 'UPLOAD_MAX_BYTES' | 'UPLOAD_MAX_PHOTOS_PER_GARMENT' | 'UPLOAD_ALLOWED_MIME_TYPES' | 'UPLOAD_ALLOWED_EXTENSIONS'
  | 'WEATHER_BASE_URL' | 'WEATHER_TIMEOUT_MS' | 'WEATHER_CACHE_TTL_SECONDS' | 'WEATHER_RATE_LIMIT_PER_MINUTE'
>;

export type AppDependencies = {
  /** Non-secret runtime tuning may be overridden in tests; validated credentials always come from env. */
  env?: Partial<RuntimeEnv>;
  prisma?: Prisma;
  storage?: ObjectStorage;
  weather?: WeatherClient;
  /** Extra API routers for focused tests or extensions, mounted at /api/v1. */
  apiRouters?: RouterType[];
  health?: HealthOptions;
  authRateLimit?: { max?: number; windowMs?: number };
};

const endpointWithSsl = (endpoint: string, useSsl: boolean, port: number) => {
  const url = new URL(endpoint);
  url.protocol = useSsl ? 'https:' : 'http:';
  if (!url.port) url.port = String(port);
  return url.toString();
};

const storageFromEnvironment = (runtimeEnv: Env): ObjectStorage => {
  const common = {
    region: runtimeEnv.MINIO_REGION,
    accessKeyId: env.MINIO_ROOT_USER,
    secretAccessKey: env.MINIO_ROOT_PASSWORD,
    bucket: runtimeEnv.MINIO_BUCKET,
    forcePathStyle: runtimeEnv.MINIO_FORCE_PATH_STYLE,
    signedUrlTtlSeconds: runtimeEnv.MINIO_SIGNED_URL_TTL_SECONDS,
    requestTimeoutMs: runtimeEnv.MINIO_REQUEST_TIMEOUT_MS,
  };
  const internal = new MinioStorage({ ...common, endpoint: endpointWithSsl(runtimeEnv.MINIO_ENDPOINT, runtimeEnv.MINIO_USE_SSL, runtimeEnv.MINIO_PORT) });
  const publicSigner = new MinioStorage({ ...common, endpoint: endpointWithSsl(runtimeEnv.MINIO_PUBLIC_ENDPOINT, runtimeEnv.MINIO_USE_SSL, runtimeEnv.MINIO_PORT) });
  return {
    createPutUrl: (input) => publicSigner.createPutUrl(input),
    createGetUrl: (input) => publicSigner.createGetUrl(input),
    headObject: (key) => internal.headObject(key),
    deleteObject: (key) => internal.deleteObject(key),
    checkBucket: () => internal.checkBucket(),
  };
};

const weatherProviderFromEnvironment = (baseUrl: string): WeatherProvider => ({
  async getCurrentWeather({ lat, lon }: WeatherCoordinates, signal: AbortSignal): Promise<Weather> {
    const url = new URL('forecast', `${baseUrl.replace(/\/$/, '')}/`);
    url.searchParams.set('latitude', String(lat));
    url.searchParams.set('longitude', String(lon));
    url.searchParams.set('current', 'temperature_2m,precipitation,wind_speed_10m');
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`Weather provider returned ${response.status}`);
    const payload = await response.json() as { current?: { temperature_2m?: number; precipitation?: number; wind_speed_10m?: number; time?: string } };
    const current = payload.current;
    if (!current || current.temperature_2m === undefined || current.precipitation === undefined || current.wind_speed_10m === undefined || !current.time) throw new Error('Weather provider returned an incomplete response');
    return { temperatureCelsius: current.temperature_2m, precipitationMm: current.precipitation, windSpeedKph: current.wind_speed_10m, observedAt: current.time };
  },
});

const extensionsByMime: Record<string, readonly string[]> = {
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
  'image/webp': ['webp'],
};

function photoMediaTypesFromEnvironment(runtimeEnv: Env): Readonly<Record<string, string>> {
  const mediaTypes: Record<string, string> = {};
  for (const mimeType of runtimeEnv.UPLOAD_ALLOWED_MIME_TYPES) {
    const extension = extensionsByMime[mimeType]?.find((candidate) => runtimeEnv.UPLOAD_ALLOWED_EXTENSIONS.includes(candidate as 'jpg' | 'jpeg' | 'png' | 'webp'));
    if (!extension) throw new Error(`UPLOAD_ALLOWED_EXTENSIONS must include an extension for ${mimeType}`);
    mediaTypes[mimeType] = extension;
  }
  for (const extension of runtimeEnv.UPLOAD_ALLOWED_EXTENSIONS) {
    if (!runtimeEnv.UPLOAD_ALLOWED_MIME_TYPES.some((mimeType) => extensionsByMime[mimeType]?.includes(extension))) {
      throw new Error(`UPLOAD_ALLOWED_EXTENSIONS contains ${extension} without its matching MIME type`);
    }
  }
  return mediaTypes;
}

/** Composition root. Every external client can be replaced by an in-memory double in tests. */
export function createApp(dependencies: AppDependencies = {}) {
  const app = express();
  const runtimeEnv: Env = { ...env, ...dependencies.env };
  const database = dependencies.prisma ?? prisma;
  const storage = dependencies.storage ?? storageFromEnvironment(runtimeEnv);
  const weather = dependencies.weather ?? new WeatherClient({
    provider: weatherProviderFromEnvironment(runtimeEnv.WEATHER_BASE_URL),
    timeoutMs: runtimeEnv.WEATHER_TIMEOUT_MS,
    cacheTtlMs: runtimeEnv.WEATHER_CACHE_TTL_SECONDS * 1_000,
    maxRequestsPerWindow: runtimeEnv.WEATHER_RATE_LIMIT_PER_MINUTE,
    rateLimitWindowMs: 60_000,
  });
  const authOptions = { accessTokenSecret: env.ACCESS_TOKEN_SECRET };
  const photoUrl = (objectKey: string) => storage.createGetUrl({ key: objectKey });

  const authService = new AuthService(new PrismaAuthRepository(database), {
    accessTokenSecret: env.ACCESS_TOKEN_SECRET,
    refreshTokenSecret: env.REFRESH_TOKEN_SECRET,
    accessTokenTtlSeconds: env.ACCESS_TOKEN_TTL_SECONDS,
    refreshTokenTtlSeconds: env.REFRESH_TOKEN_TTL_SECONDS,
  });
  const profileService = new ProfileService(new PrismaProfileRepository(database));
  const garmentsService = new GarmentsService(new PrismaGarmentRepository(database));
  const photosService = new GarmentPhotosService(new PrismaGarmentPhotoRepository(database), storage, {
    maxBytes: runtimeEnv.UPLOAD_MAX_BYTES,
    maxPhotos: runtimeEnv.UPLOAD_MAX_PHOTOS_PER_GARMENT,
    mediaTypes: photoMediaTypesFromEnvironment(runtimeEnv),
  });
  const outfitsService = new OutfitsService(createPrismaOutfitRepository(database, photoUrl));
  const sharingService = new SharingService(createPrismaSharingRepository(database, photoUrl));
  const favoritesService = new FavoritesService(createPrismaFavoritesRepository(database, photoUrl));
  const recommendationsService = new RecommendationService({
    listForRecommendation: async (ownerId) => database.garment.findMany({
      where: { ownerId }, select: { id: true, category: true, available: true, status: true, warmth: true, waterproof: true },
    }),
  }, weather);

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: runtimeEnv.CORS_ORIGINS.length > 0 ? runtimeEnv.CORS_ORIGINS : true }));
  app.use(express.json({ limit: runtimeEnv.UPLOAD_MAX_BYTES }));
  app.use(requestId);

  app.use('/health', createHealthRouter(dependencies.health ?? {
    dependencies: [
      { name: 'database', check: async () => { await database.$queryRawUnsafe('SELECT 1'); } },
      { name: 'storage', check: async () => storage.checkBucket() },
    ],
  }));
  registerOpenApi(app);

  app.use('/api/v1/auth', createRateLimit(dependencies.authRateLimit), createAuthRouter({ ...authOptions, service: authService }));
  app.use('/api/v1/profiles', createProfileRouter({ ...authOptions, service: profileService }));

  const protectedApi = Router();
  protectedApi.use(authenticate(authOptions));
  protectedApi.use('/garments', createGarmentsRouter(garmentsService));
  protectedApi.use('/garments/:garmentId/photos', createGarmentPhotosRouter(photosService, storage));
  protectedApi.use('/outfits', createOutfitsRouter(outfitsService));
  protectedApi.use('/favorites', createFavoritesRouter(favoritesService));
  protectedApi.use(createRecommendationRouter(recommendationsService));
  protectedApi.use(createSharingRouter(sharingService));

  // The public endpoint is registered before the protected sharing router.
  app.get('/api/v1/shared/:shareId', asyncHandler(async (request, response) => {
    response.json({ data: await sharingService.getPublic(z.string().parse(request.params.shareId)) });
  }));
  app.use('/api/v1', protectedApi);
  for (const router of dependencies.apiRouters ?? []) app.use('/api/v1', router);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

function createRateLimit({ max = 10, windowMs = 60_000 }: { max?: number; windowMs?: number } = {}): RequestHandler {
  const requests = new Map<string, { count: number; resetAt: number }>();
  return (request, response, next) => {
    const key = request.ip || 'unknown';
    const now = Date.now();
    const current = requests.get(key);
    if (!current || current.resetAt <= now) {
      requests.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (current.count >= max) {
      response.setHeader('retry-after', String(Math.max(1, Math.ceil((current.resetAt - now) / 1000))));
      return response.status(429).json({ error: { code: 'RATE_LIMITED', message: 'Too many authentication attempts.' } });
    }
    current.count += 1;
    return next();
  };
}

export const app = createApp();
