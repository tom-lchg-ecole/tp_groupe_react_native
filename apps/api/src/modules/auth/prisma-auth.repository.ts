import type { PrismaClient } from '../../generated/prisma/client.js';
import type { AuthRepository, AuthSessionRecord, AuthUser } from './auth.repository.js';

const userSelect = { id: true, email: true, passwordHash: true, displayName: true } as const;
const toUser = (user: { id: string; email: string; passwordHash: string; displayName: string }): AuthUser => ({
  id: user.id,
  email: user.email,
  passwordHash: user.passwordHash,
  profile: { displayName: user.displayName },
});

export class PrismaAuthRepository implements AuthRepository {
  public constructor(private readonly prisma: PrismaClient) {}

  async findUserByEmail(email: string): Promise<AuthUser | null> {
    const user = await this.prisma.user.findUnique({ where: { email }, select: userSelect });
    return user ? toUser(user) : null;
  }

  async findUserById(id: string): Promise<AuthUser | null> {
    const user = await this.prisma.user.findUnique({ where: { id }, select: userSelect });
    return user ? toUser(user) : null;
  }

  async createUser(input: { email: string; passwordHash: string; displayName: string }): Promise<AuthUser> {
    const user = await this.prisma.user.create({ data: input, select: userSelect });
    return toUser(user);
  }

  async createSession(input: { id: string; userId: string; refreshTokenHash: string; expiresAt: Date }): Promise<void> {
    await this.prisma.refreshToken.create({ data: { id: input.id, userId: input.userId, tokenHash: input.refreshTokenHash, expiresAt: input.expiresAt } });
  }

  async findSession(id: string): Promise<AuthSessionRecord | null> {
    const session = await this.prisma.refreshToken.findUnique({
      where: { id },
      include: { user: { select: userSelect } },
    });
    return session ? { ...session, refreshTokenHash: session.tokenHash, user: toUser(session.user) } : null;
  }

  async rotateRefreshToken(input: {
    previousId: string; previousHash: string; nextId: string; userId: string; nextHash: string; expiresAt: Date;
  }): Promise<boolean> {
    try {
      await this.prisma.$transaction(async (transaction) => {
        await transaction.refreshToken.create({
          data: { id: input.nextId, userId: input.userId, tokenHash: input.nextHash, expiresAt: input.expiresAt },
        });
        const updated = await transaction.refreshToken.updateMany({
          where: { id: input.previousId, tokenHash: input.previousHash, revokedAt: null, expiresAt: { gt: new Date() } },
          data: { revokedAt: new Date(), replacedById: input.nextId },
        });
        if (updated.count !== 1) throw new Error('Refresh token already rotated.');
      });
      return true;
    } catch {
      return false;
    }
  }

  async revokeSession(id: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({ where: { id, revokedAt: null }, data: { revokedAt: new Date() } });
  }

  async revokeUserSessions(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
  }

  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    await this.prisma.user.update({ where: { id: userId }, data: { passwordHash } });
  }

  async deleteUser(userId: string): Promise<void> {
    await this.prisma.user.delete({ where: { id: userId } });
  }
}
