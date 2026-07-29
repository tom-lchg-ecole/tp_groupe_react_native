export type WeatherCoordinates = { lat: number; lon: number };

export type Weather = {
  temperatureCelsius: number;
  precipitationMm: number;
  windSpeedKph: number;
  observedAt: string;
};

export interface WeatherProvider {
  getCurrentWeather(coordinates: WeatherCoordinates, signal: AbortSignal): Promise<Weather>;
}

export type WeatherClientOptions = {
  provider: WeatherProvider;
  cacheTtlMs?: number;
  timeoutMs?: number;
  maxRequestsPerWindow?: number;
  rateLimitWindowMs?: number;
  now?: () => number;
};

type CacheEntry = { expiresAt: number; weather: Weather };
type RateLimitEntry = { count: number; resetAt: number };

/** Provider-agnostic weather access with coordinate validation and bounded work. */
export class WeatherClient {
  private readonly cache = new Map<string, CacheEntry>();
  private readonly rateLimits = new Map<string, RateLimitEntry>();
  private readonly cacheTtlMs: number;
  private readonly timeoutMs: number;
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly now: () => number;

  constructor(private readonly options: WeatherClientOptions) {
    this.cacheTtlMs = options.cacheTtlMs ?? 5 * 60_000;
    this.timeoutMs = options.timeoutMs ?? 2_000;
    this.maxRequests = options.maxRequestsPerWindow ?? 30;
    this.windowMs = options.rateLimitWindowMs ?? 60_000;
    this.now = options.now ?? Date.now;
  }

  async getCurrentWeather(coordinates: WeatherCoordinates, requester = 'anonymous'): Promise<Weather> {
    validateCoordinates(coordinates);
    const key = `${coordinates.lat.toFixed(3)},${coordinates.lon.toFixed(3)}`;
    const cached = this.cache.get(key);
    if (cached && cached.expiresAt > this.now()) return cached.weather;

    this.consumeRateLimit(requester);
    const controller = new AbortController();
    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      const weather = normalizeWeather(await Promise.race([
        this.options.provider.getCurrentWeather(coordinates, controller.signal),
        new Promise<never>((_resolve, reject) => {
          timeout = setTimeout(() => {
            controller.abort();
            reject(new WeatherUnavailableError('Weather provider timed out'));
          }, this.timeoutMs);
        }),
      ]));
      this.cache.set(key, { weather, expiresAt: this.now() + this.cacheTtlMs });
      return weather;
    } catch (error) {
      if (controller.signal.aborted) throw new WeatherUnavailableError('Weather provider timed out');
      throw error instanceof WeatherUnavailableError ? error : new WeatherUnavailableError('Weather provider is unavailable');
    } finally {
      if (timeout) clearTimeout(timeout);
    }
  }

  private consumeRateLimit(requester: string) {
    const now = this.now();
    const entry = this.rateLimits.get(requester);
    if (!entry || entry.resetAt <= now) {
      this.rateLimits.set(requester, { count: 1, resetAt: now + this.windowMs });
      return;
    }
    if (entry.count >= this.maxRequests) throw new WeatherRateLimitError();
    entry.count += 1;
  }
}

export class WeatherUnavailableError extends Error {}
export class WeatherRateLimitError extends Error {}

export function validateCoordinates({ lat, lon }: WeatherCoordinates): void {
  if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) {
    throw new WeatherValidationError('Coordinates must be valid latitude and longitude values');
  }
}

export class WeatherValidationError extends Error {}

export function normalizeWeather(weather: Weather): Weather {
  if (!Number.isFinite(weather.temperatureCelsius) || !Number.isFinite(weather.precipitationMm) || !Number.isFinite(weather.windSpeedKph)) {
    throw new WeatherUnavailableError('Weather provider returned invalid measurements');
  }
  return {
    temperatureCelsius: Math.round(weather.temperatureCelsius * 10) / 10,
    precipitationMm: Math.max(0, Math.round(weather.precipitationMm * 10) / 10),
    windSpeedKph: Math.max(0, Math.round(weather.windSpeedKph * 10) / 10),
    observedAt: new Date(weather.observedAt).toISOString(),
  };
}
