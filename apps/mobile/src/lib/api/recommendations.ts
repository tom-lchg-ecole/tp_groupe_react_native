import { apiClient } from './client';

export type RecommendationOccasion = 'casual' | 'work' | 'sport' | 'formal' | 'other';

export interface WeatherSnapshot {
  city: string;
  temperatureC: number;
}

export interface RecommendedGarment {
  id: string;
  category: 'top' | 'bottom' | 'dress' | 'outerwear' | 'shoes' | 'accessory';
}

export interface RecommendationResult {
  garmentIds: string[];
  reasons: string[];
  fallback: boolean;
}

export interface RecommendationResponse {
  weather: WeatherSnapshot;
  recommendation: RecommendationResult;
  garments: RecommendedGarment[];
}

type RuntimeRecommendationResponse = {
  data?: unknown;
};

const categories = new Set<RecommendedGarment['category']>([
  'top', 'bottom', 'dress', 'outerwear', 'shoes', 'accessory',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function malformedResponse(message: string): never {
  throw new Error(`La réponse de recommandation est invalide : ${message}`);
}

function requireString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.length === 0) malformedResponse(`${field} est requis.`);
  return value;
}

function requireNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) malformedResponse(`${field} est requis.`);
  return value;
}

function normalizeCategory(value: unknown, field: string): RecommendedGarment['category'] {
  const category = requireString(value, field).toLowerCase() as RecommendedGarment['category'];
  if (!categories.has(category)) malformedResponse(`${field} est inconnu.`);
  return category;
}

function decodeRecommendationResponse(payload: RuntimeRecommendationResponse): RecommendationResponse {
  if (!isRecord(payload.data)) malformedResponse('data est requis.');
  const { weather, recommendation, garments } = payload.data;
  if (!isRecord(weather)) malformedResponse('data.weather est requis.');
  if (!isRecord(recommendation)) malformedResponse('data.recommendation est requis.');
  if (!Array.isArray(garments)) malformedResponse('data.garments est requis.');
  if (!Array.isArray(recommendation.garmentIds) || recommendation.garmentIds.some((id) => typeof id !== 'string' || id.length === 0)) {
    malformedResponse('data.recommendation.garmentIds est requis.');
  }

  const decodedGarments = garments.map((garment, index) => {
    if (!isRecord(garment)) malformedResponse(`data.garments[${index}] est invalide.`);
    return {
      id: requireString(garment.id, `data.garments[${index}].id`),
      category: normalizeCategory(garment.category, `data.garments[${index}].category`),
    };
  });

  return {
    weather: {
      city: 'Votre position',
      temperatureC: requireNumber(weather.temperatureCelsius, 'data.weather.temperatureCelsius'),
    },
    recommendation: {
      garmentIds: recommendation.garmentIds,
      reasons: [requireString(recommendation.summary, 'data.recommendation.summary')],
      fallback: decodedGarments.length < 2,
    },
    garments: decodedGarments,
  };
}

/** GET /recommendations. `attempt` remains a client query strategy because the runtime endpoint does not accept it. */
export async function fetchRecommendation(
  lat: number,
  lon: number,
  occasion: RecommendationOccasion,
): Promise<RecommendationResponse> {
  const query = new URLSearchParams({ lat: String(lat), lon: String(lon), occasion });
  const payload = await apiClient.request<RuntimeRecommendationResponse>(`/recommendations?${query.toString()}`);
  return decodeRecommendationResponse(payload);
}
