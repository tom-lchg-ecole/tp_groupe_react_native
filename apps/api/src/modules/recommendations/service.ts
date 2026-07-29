import type { Weather, WeatherClient, WeatherCoordinates } from '../../infrastructure/weather/weather-client.js';

export type RecommendationOccasion = 'casual' | 'work' | 'sport' | 'formal' | 'other';

export type RecommendationGarment = {
  id: string;
  category: string;
  available: boolean;
  status: 'ACTIVE' | 'ARCHIVED' | 'active' | 'archived' | string;
  warmth?: number | null;
  waterproof?: boolean | null;
};

export interface RecommendationGarmentRepository {
  listForRecommendation(ownerId: string): Promise<RecommendationGarment[]>;
}

export type Recommendation = { summary: string; occasion: RecommendationOccasion; garmentIds: string[] };
export type RecommendationResult = { weather: Weather; recommendation: Recommendation; garments: RecommendationGarment[] };

export class RecommendationService {
  constructor(private readonly garments: RecommendationGarmentRepository, private readonly weather: WeatherClient) {}

  async recommend(ownerId: string, coordinates: WeatherCoordinates, occasion: RecommendationOccasion, requester?: string): Promise<RecommendationResult> {
    const weather = await this.weather.getCurrentWeather(coordinates, requester ?? ownerId);
    const garments = (await this.garments.listForRecommendation(ownerId))
      .filter((garment) => garment.status.toUpperCase() === 'ACTIVE' && garment.available);
    const selected = selectGarments(garments, weather);
    return {
      weather,
      garments: selected,
      recommendation: {
        occasion,
        garmentIds: selected.map(({ id }) => id),
        summary: describeRecommendation(weather, selected.length),
      },
    };
  }
}

function selectGarments(garments: RecommendationGarment[], weather: Weather): RecommendationGarment[] {
  const targetWarmth = weather.temperatureCelsius < 8 ? 3 : weather.temperatureCelsius < 17 ? 2 : 1;
  return garments
    .slice()
    .sort((a, b) => Math.abs((a.warmth ?? targetWarmth) - targetWarmth) - Math.abs((b.warmth ?? targetWarmth) - targetWarmth))
    .slice(0, 4);
}

function describeRecommendation(weather: Weather, itemCount: number): string {
  if (itemCount === 0) return 'No active, available garments match this recommendation.';
  if (weather.precipitationMm > 0) return 'Choose an active, available outfit suitable for rain.';
  if (weather.temperatureCelsius < 10) return 'Choose an active, available warm outfit.';
  return 'Choose an active, available outfit for the current conditions.';
}
