import { expect, test } from 'vitest';

import { WeatherClient, WeatherRateLimitError, WeatherValidationError } from '../src/infrastructure/weather/weather-client.js';

test('WeatherClient normalizes cached provider responses', async () => {
  let calls = 0;
  const client = new WeatherClient({
    provider: { getCurrentWeather: async () => {
      calls += 1;
      return { temperatureCelsius: 12.345, precipitationMm: -1, windSpeedKph: 8.888, observedAt: '2026-01-01T00:00:00Z' };
    } },
  });
  const first = await client.getCurrentWeather({ lat: 48.8566, lon: 2.3522 }, 'client');
  const second = await client.getCurrentWeather({ lat: 48.8566, lon: 2.3522 }, 'client');
  expect(first).toEqual({ temperatureCelsius: 12.3, precipitationMm: 0, windSpeedKph: 8.9, observedAt: '2026-01-01T00:00:00.000Z' });
  expect(second).toEqual(first);
  expect(calls).toBe(1);
});

test('WeatherClient rejects invalid coordinates and limits uncached calls', async () => {
  const client = new WeatherClient({
    provider: { getCurrentWeather: async () => ({ temperatureCelsius: 1, precipitationMm: 0, windSpeedKph: 1, observedAt: '2026-01-01T00:00:00Z' }) },
    cacheTtlMs: 0,
    maxRequestsPerWindow: 1,
  });
  await expect(client.getCurrentWeather({ lat: 91, lon: 0 })).rejects.toBeInstanceOf(WeatherValidationError);
  await client.getCurrentWeather({ lat: 1, lon: 1 }, 'client');
  await expect(client.getCurrentWeather({ lat: 2, lon: 2 }, 'client')).rejects.toBeInstanceOf(WeatherRateLimitError);
});
