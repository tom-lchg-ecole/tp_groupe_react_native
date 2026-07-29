import type { PrismaClient } from '../../generated/prisma/client.js';
import type { ProfileAggregate, ProfileRepository } from './profile.repository.js';

const profileSelect = {
  id: true,
  email: true,
  displayName: true,
  createdAt: true,
  updatedAt: true,
} as const;

export class PrismaProfileRepository implements ProfileRepository {
  public constructor(private readonly prisma: PrismaClient) {}

  async getAggregate(userId: string): Promise<ProfileAggregate | null> {
    return this.prisma.user.findUnique({ where: { id: userId }, select: profileSelect });
  }

  async updateDisplayName(userId: string, displayName: string): Promise<ProfileAggregate | null> {
    const updated = await this.prisma.user.updateMany({ where: { id: userId }, data: { displayName } });
    if (updated.count !== 1) return null;
    return this.getAggregate(userId);
  }
}
