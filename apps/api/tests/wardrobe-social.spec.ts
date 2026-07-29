import { expect, test } from 'vitest';

import { FavoritesService } from '../src/modules/favorites/service.js';
import { GarmentsService, type GarmentRepository } from '../src/modules/garments/service.js';
import { OutfitsService, type OutfitRepository } from '../src/modules/outfits/service.js';
import { SharingService, type SharingRepository } from '../src/modules/sharing/service.js';
import { garment, ids } from './support/fakes.js';

test('garments default lists to active, preserve ownership, and block referenced deletion', async () => {
  let listed: unknown;
  const repository: GarmentRepository = {
    create: async () => garment(), findOwned: async (id, owner) => id === ids.garment && owner === ids.user ? garment() : null,
    update: async () => null, list: async (_owner, filters) => { listed = filters; return { items: [garment()], nextCursor: 'next' }; },
    hasOutfitReferences: async () => true, delete: async () => true,
  };
  const service = new GarmentsService(repository);
  expect((await service.list(ids.user, { limit: 20 })).nextCursor).toBe('next');
  expect(listed).toEqual({ limit: 20, status: 'active' });
  await expect(service.get(ids.other, ids.garment)).rejects.toMatchObject({ code: 'NOT_FOUND' });
  await expect(service.remove(ids.user, ids.garment)).rejects.toMatchObject({ code: 'GARMENT_REFERENCED_BY_OUTFIT' });
});

test('outfit composition is transactional and rejects duplicate, foreign, or inactive garments', async () => {
  let createdIds: string[] = [];
  const repository: OutfitRepository = {
    transaction: async (operation) => operation(repository), countComposableGarments: async (_owner, values) => values.length - 1,
    create: async (_owner, _input, values) => { createdIds = values; return outfit(); }, findOwned: async () => null,
    listOwned: async () => ({ items: [] }), update: async () => null, delete: async () => false,
  };
  const service = new OutfitsService(repository);
  await expect(service.create(ids.user, { name: 'Winter', garmentIds: [ids.garment, ids.garment] })).rejects.toMatchObject({ code: 'DUPLICATE_GARMENT' });
  await expect(service.create(ids.user, { name: 'Winter', garmentIds: [ids.garment] })).rejects.toMatchObject({ code: 'INVALID_OUTFIT_COMPOSITION' });
  expect(createdIds).toEqual([]);
});

test('favorites hide inaccessible resources and are idempotent at repository boundary', async () => {
  let adds = 0;
  const service = new FavoritesService({
    isFavoritable: async (user) => user === ids.user,
    add: async (userId, targetType, targetId) => { adds += 1; return { userId, targetType, targetId, createdAt: new Date() }; },
    remove: async () => {}, listGarments: async () => ({ items: [] }), listOutfits: async () => ({ items: [] }),
  });
  await expect(service.add(ids.other, 'garment', ids.garment)).rejects.toMatchObject({ code: 'NOT_FOUND' });
  await service.add(ids.user, 'garment', ids.garment);
  await service.add(ids.user, 'garment', ids.garment);
  expect(adds).toBe(2);
});

test('sharing preserves a published token, rotates it, hides private links, and rejects foreign owners', async () => {
  let current = outfit({ visibility: 'published', shareId: 'old-public-id-token-long-enough' });
  const repository: SharingRepository = {
    transaction: async <T>(operation: (r: SharingRepository) => Promise<T>) => operation(repository),
    findOwned: async (_id: string, owner: string) => owner === ids.user ? current : null,
    publish: async (_id: string, _owner: string, shareId: string) => current = outfit({ visibility: 'published', shareId }),
    unpublish: async () => current = outfit({ visibility: 'private', shareId: null }),
    findPublishedByShareId: async (shareId: string) => current.visibility === 'published' && current.shareId === shareId ? current : null,
  };
  const service = new SharingService(repository);
  expect((await service.publish(ids.user, current.id)).shareId).toBe('old-public-id-token-long-enough');
  const rotated = await service.rotate(ids.user, current.id);
  expect(rotated.shareId).not.toBe('old-public-id-token-long-enough');
  await service.unpublish(ids.user, current.id);
  await expect(service.getPublic(rotated.shareId!)).rejects.toMatchObject({ code: 'NOT_FOUND' });
  await expect(service.publish(ids.other, current.id)).rejects.toMatchObject({ code: 'NOT_FOUND' });
});

function outfit(overrides: Partial<import('../src/modules/outfits/service.js').Outfit> = {}) {
  return { id: '44444444-4444-4444-8444-444444444444', ownerId: ids.user, name: 'Winter', occasion: null, visibility: 'private' as const, shareId: null, items: [], createdAt: new Date(), updatedAt: new Date(), ...overrides };
}
