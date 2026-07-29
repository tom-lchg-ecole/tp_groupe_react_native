import { createHash, createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

export interface TokenClaims {
  sub: string;
  sid: string;
  type: 'access' | 'refresh';
  iat: number;
  exp: number;
}

interface SignedTokenOptions {
  subject: string;
  sessionId?: string;
  type: TokenClaims['type'];
  secret: string;
  ttlSeconds: number;
}

const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
const sign = (input: string, secret: string) => createHmac('sha256', secret).update(input).digest('base64url');

export function signToken(options: SignedTokenOptions): string {
  const now = Math.floor(Date.now() / 1000);
  const claims: TokenClaims = {
    sub: options.subject,
    sid: options.sessionId ?? randomUUID(),
    type: options.type,
    iat: now,
    exp: now + options.ttlSeconds,
  };
  const header = encode({ alg: 'HS256', typ: 'JWT' });
  const payload = encode(claims);
  return `${header}.${payload}.${sign(`${header}.${payload}`, options.secret)}`;
}

export function verifyToken(token: string, secret: string, expectedType: TokenClaims['type']): TokenClaims | null {
  const [header, payload, signature, ...extra] = token.split('.');
  if (!header || !payload || !signature || extra.length > 0) return null;
  const expected = sign(`${header}.${payload}`, secret);
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (actualBuffer.length !== expectedBuffer.length || !timingSafeEqual(actualBuffer, expectedBuffer)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Partial<TokenClaims>;
    if (
      typeof parsed.sub !== 'string' || typeof parsed.sid !== 'string' || parsed.type !== expectedType ||
      typeof parsed.iat !== 'number' || typeof parsed.exp !== 'number' || parsed.exp <= Math.floor(Date.now() / 1000)
    ) return null;
    return parsed as TokenClaims;
  } catch {
    return null;
  }
}

export const hashRefreshToken = (token: string) => createHash('sha256').update(token).digest('hex');
