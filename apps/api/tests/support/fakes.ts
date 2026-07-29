import { randomUUID } from 'node:crypto';

import type { ObjectStorage, StoredObject } from '../../src/infrastructure/storage/minio.js';
import type { WeatherProvider } from '../../src/infrastructure/weather/weather-client.js';
import type { AuthRepository, AuthSessionRecord, AuthUser } from '../../src/modules/auth/auth.repository.js';
import type { Garment } from '../../src/modules/garments/service.js';

export const ids = { user: '11111111-1111-4111-8111-111111111111', other: '22222222-2222-4222-8222-222222222222', garment: '33333333-3333-4333-8333-333333333333' };

export const garment = (overrides: Partial<Garment> = {}): Garment => ({
  id: ids.garment, ownerId: ids.user, name: 'Coat', category: 'outerwear', color: null, size: null, brand: null,
  materials: null, season: 'winter', warmth: 3, waterproof: false, style: null, description: null,
  available: true, status: 'active', createdAt: new Date('2026-01-01'), updatedAt: new Date('2026-01-01'), ...overrides,
});

export class FakeStorage implements ObjectStorage {
  public readonly objects = new Map<string, StoredObject>();
  public readonly deleted: string[] = [];
  async createPutUrl({ key }: { key: string; contentType: string }): Promise<string> { return `https://upload.test/${key}`; }
  async createGetUrl({ key }: { key: string }): Promise<string> { return `https://read.test/${key}`; }
  async headObject(key: string): Promise<StoredObject | null> { return this.objects.get(key) ?? null; }
  async deleteObject(key: string): Promise<void> { this.deleted.push(key); this.objects.delete(key); }
  async checkBucket(): Promise<void> {}
}

export class FakeWeatherProvider implements WeatherProvider {
  public calls = 0;
  async getCurrentWeather() { this.calls += 1; return { temperatureCelsius: 8, precipitationMm: 0, windSpeedKph: 10, observedAt: '2026-01-01T00:00:00Z' }; }
}

/** Minimal Prisma-shaped double for repository tests; handlers can be replaced per model. */
export const createPrismaDouble = <T extends object>(models: T) => ({
  $transaction: async <R>(operation: (client: T) => Promise<R>) => operation(models),
  ...models,
});

export class FakeAuthRepository implements AuthRepository {
  readonly users = new Map<string, AuthUser>();
  readonly sessions = new Map<string, AuthSessionRecord>();
  async findUserByEmail(email: string) { return [...this.users.values()].find((user) => user.email === email) ?? null; }
  async findUserById(id: string) { return this.users.get(id) ?? null; }
  async createUser(input: { email: string; passwordHash: string; displayName: string }) {
    const user = { id: randomUUID(), email: input.email, passwordHash: input.passwordHash, profile: { displayName: input.displayName } };
    this.users.set(user.id, user); return user;
  }
  async createSession(input: { id: string; userId: string; refreshTokenHash: string; expiresAt: Date }) {
    const user = this.users.get(input.userId)!;
    this.sessions.set(input.id, { ...input, revokedAt: null, user });
  }
  async findSession(id: string) { return this.sessions.get(id) ?? null; }
  async rotateRefreshToken(input: { previousId: string; previousHash: string; nextId: string; userId: string; nextHash: string; expiresAt: Date }) {
    const previous = this.sessions.get(input.previousId);
    if (!previous || previous.refreshTokenHash !== input.previousHash || previous.revokedAt) return false;
    previous.revokedAt = new Date();
    this.sessions.set(input.nextId, { id: input.nextId, userId: input.userId, refreshTokenHash: input.nextHash, expiresAt: input.expiresAt, revokedAt: null, user: previous.user });
    return true;
  }
  async revokeSession(id: string) { const session = this.sessions.get(id); if (session) session.revokedAt = new Date(); }
  async revokeUserSessions(userId: string) { for (const session of this.sessions.values()) if (session.userId === userId) session.revokedAt = new Date(); }
  async updatePassword(userId: string, passwordHash: string) { const user = this.users.get(userId); if (user) user.passwordHash = passwordHash; }
  async deleteUser(userId: string) { this.users.delete(userId); }
}
