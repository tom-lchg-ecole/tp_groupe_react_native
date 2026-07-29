export interface AuthUser {
  id: string;
  email: string;
  passwordHash: string;
  profile: { displayName: string } | null;
}

export interface AuthSessionRecord {
  id: string;
  userId: string;
  refreshTokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  user: AuthUser;
}

export interface AuthRepository {
  findUserByEmail(email: string): Promise<AuthUser | null>;
  findUserById(id: string): Promise<AuthUser | null>;
  createUser(input: { email: string; passwordHash: string; displayName: string }): Promise<AuthUser>;
  createSession(input: {
    id: string;
    userId: string;
    refreshTokenHash: string;
    expiresAt: Date;
  }): Promise<void>;
  findSession(id: string): Promise<AuthSessionRecord | null>;
  rotateRefreshToken(input: {
    previousId: string;
    previousHash: string;
    nextId: string;
    userId: string;
    nextHash: string;
    expiresAt: Date;
  }): Promise<boolean>;
  revokeSession(id: string): Promise<void>;
  revokeUserSessions(userId: string): Promise<void>;
  updatePassword(userId: string, passwordHash: string): Promise<void>;
  deleteUser(userId: string): Promise<void>;
}
