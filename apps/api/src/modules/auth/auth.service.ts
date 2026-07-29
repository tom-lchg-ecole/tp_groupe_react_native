import { randomUUID, timingSafeEqual } from 'node:crypto';

import { ApiError } from '../../shared/http.js';
import { hashPassword, verifyPassword } from '../../shared/password.js';
import { hashRefreshToken, signToken, verifyToken } from '../../shared/tokens.js';
import type { AuthRepository, AuthSessionRecord, AuthUser } from './auth.repository.js';
import type { LoginInput, RegisterInput } from './auth.schemas.js';

export interface AuthServiceOptions {
  accessTokenSecret: string;
  refreshTokenSecret: string;
  accessTokenTtlSeconds: number;
  refreshTokenTtlSeconds: number;
}

export interface AuthSessionResponse {
  user: { id: string; email: string; displayName: string };
  accessToken: string;
  refreshToken: string;
}

const publicUser = (user: AuthUser) => ({
  id: user.id,
  email: user.email,
  displayName: user.profile?.displayName ?? '',
});

export class AuthService {
  public constructor(
    private readonly repository: AuthRepository,
    private readonly options: AuthServiceOptions,
  ) {}

  public async register(input: RegisterInput): Promise<AuthSessionResponse> {
    const existing = await this.repository.findUserByEmail(input.email);
    if (existing) throw new ApiError(409, 'EMAIL_ALREADY_IN_USE', 'An account already uses this email address.');

    let user: AuthUser;
    try {
      user = await this.repository.createUser({
        email: input.email,
        passwordHash: await hashPassword(input.password),
        displayName: input.displayName,
      });
    } catch (error) {
      if ((error as { code?: unknown }).code === 'P2002') {
        throw new ApiError(409, 'EMAIL_ALREADY_IN_USE', 'An account already uses this email address.');
      }
      throw error;
    }
    return this.issueSession(user);
  }

  public async login(input: LoginInput): Promise<AuthSessionResponse> {
    const user = await this.repository.findUserByEmail(input.email);
    if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
      throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }
    return this.issueSession(user);
  }

  public async refresh(refreshToken: string): Promise<AuthSessionResponse> {
    const claims = verifyToken(refreshToken, this.options.refreshTokenSecret, 'refresh');
    if (!claims) throw new ApiError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token is invalid or expired.');

    const session = await this.repository.findSession(claims.sid);
    const tokenHash = hashRefreshToken(refreshToken);
    if (!session || !this.isUsableSession(session, claims.sub, tokenHash)) {
      // A rotated token being reused signals theft; invalidate the whole user's sessions.
      if (session) await this.repository.revokeUserSessions(session.userId);
      throw new ApiError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token is invalid or expired.');
    }

    const nextSessionId = randomUUID();
    const nextRefreshToken = signToken({
      subject: session.userId,
      sessionId: nextSessionId,
      type: 'refresh',
      secret: this.options.refreshTokenSecret,
      ttlSeconds: this.options.refreshTokenTtlSeconds,
    });
    const replaced = await this.repository.rotateRefreshToken({
      previousId: session.id,
      previousHash: tokenHash,
      nextId: nextSessionId,
      userId: session.userId,
      nextHash: hashRefreshToken(nextRefreshToken),
      expiresAt: this.refreshExpiry(),
    });
    if (!replaced) {
      await this.repository.revokeSession(session.id);
      throw new ApiError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token is invalid or expired.');
    }
    return this.asSession(session.user, nextSessionId, nextRefreshToken);
  }

  public async logout(sessionId: string): Promise<void> {
    await this.repository.revokeSession(sessionId);
  }

  public async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    const user = await this.repository.findUserById(userId);
    if (!user || !(await verifyPassword(currentPassword, user.passwordHash))) {
      throw new ApiError(401, 'INVALID_CREDENTIALS', 'Current password is invalid.');
    }
    await this.repository.updatePassword(userId, await hashPassword(newPassword));
    await this.repository.revokeUserSessions(userId);
  }

  public async deleteAccount(userId: string): Promise<void> {
    await this.repository.deleteUser(userId);
  }

  private async issueSession(user: AuthUser): Promise<AuthSessionResponse> {
    const sessionId = randomUUID();
    const refreshToken = signToken({
      subject: user.id,
      sessionId,
      type: 'refresh',
      secret: this.options.refreshTokenSecret,
      ttlSeconds: this.options.refreshTokenTtlSeconds,
    });
    await this.repository.createSession({
      id: sessionId,
      userId: user.id,
      refreshTokenHash: hashRefreshToken(refreshToken),
      expiresAt: this.refreshExpiry(),
    });
    return this.asSession(user, sessionId, refreshToken);
  }

  private asSession(user: AuthUser, sessionId: string, refreshToken: string): AuthSessionResponse {
    return {
      user: publicUser(user),
      accessToken: signToken({
        subject: user.id,
        sessionId,
        type: 'access',
        secret: this.options.accessTokenSecret,
        ttlSeconds: this.options.accessTokenTtlSeconds,
      }),
      refreshToken,
    };
  }

  private refreshExpiry(): Date {
    return new Date(Date.now() + this.options.refreshTokenTtlSeconds * 1_000);
  }

  private isUsableSession(session: AuthSessionRecord, userId: string, tokenHash: string): boolean {
    if (session.userId !== userId || session.revokedAt || session.expiresAt <= new Date()) return false;
    const expected = Buffer.from(session.refreshTokenHash, 'hex');
    const actual = Buffer.from(tokenHash, 'hex');
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  }
}
