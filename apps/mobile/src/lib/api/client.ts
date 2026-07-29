import { sessionStore } from './session-store';
import type { AuthSession } from './types';

export type AuthMode = 'required' | 'none';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
    public readonly requestId?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export type ApiRequestOptions = Omit<RequestInit, 'body'> & {
  auth?: AuthMode;
  body?: unknown;
  /** Retry after a token refresh only when this JSON request can safely be replayed. */
  replayable?: boolean;
  /** For external presigned URLs and auth/public calls that must never invoke refresh logic. */
  skipAuthRefresh?: boolean;
};

type ApiErrorPayload = { error?: { code?: string; message?: string; details?: unknown; requestId?: string } };

function resolveApiBaseUrl(configuredOrigin = process.env.EXPO_PUBLIC_API_URL): string {
  const value = configuredOrigin?.trim();
  if (!value) {
    throw new Error('EXPO_PUBLIC_API_URL est requis. Copiez apps/mobile/.env.example vers apps/mobile/.env et définissez une URL API absolue.');
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`EXPO_PUBLIC_API_URL doit être une URL absolue HTTP(S), reçue : ${value}`);
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error(`EXPO_PUBLIC_API_URL doit utiliser HTTP ou HTTPS, reçue : ${value}`);
  }

  const pathname = url.pathname.replace(/\/+$/, '');
  url.pathname = `${pathname.endsWith('/api/v1') ? pathname : `${pathname}/api/v1`}`.replace(/\/{2,}/g, '/');
  url.search = '';
  url.hash = '';
  return url.toString().replace(/\/$/, '');
}

const defaultBaseUrl = resolveApiBaseUrl();

function isJsonBody(body: unknown): body is Record<string, unknown> | unknown[] {
  return body !== undefined && body !== null && typeof body === 'object' && !(body instanceof FormData) && !(body instanceof URLSearchParams) && !(body instanceof Blob);
}

function responseIsJson(response: Response) {
  return response.headers.get('content-type')?.includes('application/json') ?? false;
}

export class ApiClient {
  private accessToken: string | null = null;
  private refreshPromise: Promise<AuthSession> | null = null;
  private onSessionRefreshed: ((session: AuthSession) => void) | null = null;
  private onSessionInvalid: (() => void) | null = null;

  constructor(private readonly baseUrl = defaultBaseUrl) {}

  setAccessToken(accessToken: string | null) {
    this.accessToken = accessToken;
  }

  configureSessionListeners(listeners: {
    onSessionRefreshed?: (session: AuthSession) => void;
    onSessionInvalid?: () => void;
  }) {
    this.onSessionRefreshed = listeners.onSessionRefreshed ?? null;
    this.onSessionInvalid = listeners.onSessionInvalid ?? null;
  }

  async request<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
    const { auth = 'required', body, replayable = isJsonBody(body), skipAuthRefresh = false, headers, ...init } = options;
    return this.perform<T>(path, { auth, body, replayable, skipAuthRefresh, headers, init }, false);
  }

  /** Uses fetch directly for a storage-provider URL; no bearer token or refresh attempt is ever added. */
  async requestPresigned<T>(url: string, init: RequestInit = {}): Promise<T> {
    const response = await fetch(url, init);
    return this.readResponse<T>(response);
  }

  private async perform<T>(
    path: string,
    options: { auth: AuthMode; body: unknown; replayable: boolean; skipAuthRefresh: boolean; headers?: HeadersInit; init: RequestInit },
    hasRetried: boolean,
  ): Promise<T> {
    const requestHeaders = new Headers(options.headers);
    if (isJsonBody(options.body)) requestHeaders.set('content-type', 'application/json');
    if (options.auth === 'required' && this.accessToken) requestHeaders.set('authorization', `Bearer ${this.accessToken}`);
    const response = await fetch(this.url(path), {
      ...options.init,
      headers: requestHeaders,
      body: isJsonBody(options.body) ? JSON.stringify(options.body) : options.body as BodyInit | undefined,
    });
    if (response.status !== 401 || hasRetried || !options.replayable || options.auth !== 'required' || options.skipAuthRefresh) {
      return this.readResponse<T>(response);
    }
    try {
      await this.refreshSession();
    } catch (error) {
      throw error instanceof ApiError ? error : new ApiError(401, 'SESSION_EXPIRED', 'Votre session a expiré.');
    }
    return this.perform<T>(path, options, true);
  }

  private async refreshSession(): Promise<AuthSession> {
    if (!this.refreshPromise) {
      this.refreshPromise = (async () => {
        const refreshToken = await sessionStore.getRefreshToken();
        if (!refreshToken) throw new ApiError(401, 'SESSION_EXPIRED', 'Votre session a expiré.');
        const session = await this.request<AuthSession>('/auth/refresh', {
          method: 'POST', auth: 'none', body: { refreshToken }, replayable: false, skipAuthRefresh: true,
        });
        this.accessToken = session.accessToken;
        await sessionStore.setRefreshToken(session.refreshToken);
        this.onSessionRefreshed?.(session);
        return session;
      })().catch(async (error: unknown) => {
        this.accessToken = null;
        await sessionStore.clear();
        this.onSessionInvalid?.();
        throw error;
      }).finally(() => { this.refreshPromise = null; });
    }
    return this.refreshPromise;
  }

  private url(path: string) {
    if (/^https?:\/\//i.test(path)) return path;
    return `${this.baseUrl}/${path.replace(/^\/+/, '')}`;
  }

  private async readResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
      const payload: ApiErrorPayload | undefined = responseIsJson(response) ? await response.json().catch(() => undefined) : undefined;
      const error = payload?.error;
      throw new ApiError(response.status, error?.code ?? 'HTTP_ERROR', error?.message ?? `La requête a échoué (${response.status}).`, error?.details, error?.requestId);
    }
    if (response.status === 204) return undefined as T;
    return responseIsJson(response) ? await response.json() as T : undefined as T;
  }
}

export const apiClient = new ApiClient();
