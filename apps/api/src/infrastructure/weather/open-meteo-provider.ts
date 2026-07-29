import type { Weather, WeatherCoordinates, WeatherProvider } from './weather-client.js';

type OpenMeteoResponse = {
  current?: { temperature_2m?: number; precipitation?: number; wind_speed_10m?: number; time?: string };
};

/** Minimal adapter kept behind WeatherProvider so it is never required in tests. */
export class OpenMeteoProvider implements WeatherProvider {
  async getCurrentWeather({ lat, lon }: WeatherCoordinates, signal: AbortSignal): Promise<Weather> {
    const url = new URL('https://api.open-meteo.com/v1/forecast');
    url.searchParams.set('latitude', String(lat));
    url.searchParams.set('longitude', String(lon));
    url.searchParams.set('current', 'temperature_2m,precipitation,wind_speed_10m');
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`Weather provider returned ${response.status}`);
    const payload = await response.json() as OpenMeteoResponse;
    const current = payload.current;
    if (!current || current.temperature_2m === undefined || current.precipitation === undefined || current.wind_speed_10m === undefined || !current.time) {
      throw new Error('Weather provider returned an incomplete response');
    }
    return { temperatureCelsius: current.temperature_2m, precipitationMm: current.precipitation, windSpeedKph: current.wind_speed_10m, observedAt: current.time };
  }
}
