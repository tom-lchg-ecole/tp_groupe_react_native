import { expect, test } from 'vitest';

import { WeatherClient } from '../src/infrastructure/weather/weather-client.js';
import { GarmentPhotosService, maxGarmentPhotoBytes } from '../src/modules/garment-photos/service.js';
import { RecommendationService } from '../src/modules/recommendations/service.js';
import { FakeStorage, FakeWeatherProvider, ids } from './support/fakes.js';

test('photo uploads enforce ownership, MIME/size/key rules, idempotency, and object deletion', async () => {
  const storage = new FakeStorage();
  let stored: { id: string; objectKey: string } | null = null;
  const service = new GarmentPhotosService({
    findGarmentOwned: async (_garmentId, owner) => owner === ids.user ? { id: ids.garment } : null,
    findByObjectKey: async (_garmentId, key) => stored?.objectKey === key ? { id: stored.id, garmentId: ids.garment, objectKey: key, mimeType: 'image/jpeg', sizeBytes: 12, position: 0, createdAt: new Date() } : null,
    count: async () => 0, list: async () => [],
    create: async (input) => { stored = { id: 'photo', objectKey: input.objectKey }; return { id: 'photo', ...input, position: 0, createdAt: new Date() }; },
    delete: async (_id, _garment) => stored ? { id: stored.id, garmentId: ids.garment, objectKey: stored.objectKey, mimeType: 'image/jpeg', sizeBytes: 12, position: 0, createdAt: new Date() } : null,
  }, storage);
  await expect(service.presign(ids.other, { garmentId: ids.garment, mimeType: 'image/jpeg', sizeBytes: 12 })).rejects.toMatchObject({ code: 'NOT_FOUND' });
  await expect(service.presign(ids.user, { garmentId: ids.garment, mimeType: 'image/gif', sizeBytes: 12 })).rejects.toMatchObject({ code: 'UNSUPPORTED_MEDIA_TYPE' });
  await expect(service.presign(ids.user, { garmentId: ids.garment, mimeType: 'image/jpeg', sizeBytes: maxGarmentPhotoBytes + 1 })).rejects.toMatchObject({ code: 'INVALID_UPLOAD_SIZE' });
  const presigned = await service.presign(ids.user, { garmentId: ids.garment, mimeType: 'image/jpeg', sizeBytes: 12 });
  storage.objects.set(presigned.objectKey, { contentLength: 12, contentType: 'image/jpeg' });
  const first = await service.confirm(ids.user, { garmentId: ids.garment, mimeType: 'image/jpeg', sizeBytes: 12, objectKey: presigned.objectKey });
  expect((await service.confirm(ids.user, { garmentId: ids.garment, mimeType: 'image/jpeg', sizeBytes: 12, objectKey: presigned.objectKey })).id).toBe(first.id);
  await service.remove(ids.user, ids.garment, first.id);
  expect(storage.deleted).toEqual([presigned.objectKey]);
});

test('recommendations return only active available garments and enrich with weather', async () => {
  const provider = new FakeWeatherProvider();
  const weather = new WeatherClient({ provider });
  const service = new RecommendationService({ listForRecommendation: async () => [
    { id: 'active', category: 'coat', status: 'ACTIVE', available: true, warmth: 3 },
    { id: 'archived', category: 'coat', status: 'ARCHIVED', available: true },
    { id: 'unavailable', category: 'coat', status: 'ACTIVE', available: false },
  ] }, weather);
  const result = await service.recommend(ids.user, { lat: 48.85, lon: 2.35 }, 'work');
  expect(result.recommendation.garmentIds).toEqual(['active']);
  expect(result.weather.temperatureCelsius).toBe(8);
  expect(provider.calls).toBe(1);
});
