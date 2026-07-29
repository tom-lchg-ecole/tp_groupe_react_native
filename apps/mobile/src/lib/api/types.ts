/** Runtime DTOs local to the mobile app. They mirror API responses without coupling UI code to transport details. */

export type Page<T> = {
  data: T[];
  meta: { nextCursor: string | null };
};

export type GarmentCategory = 'top' | 'bottom' | 'dress' | 'outerwear' | 'shoes' | 'accessory';
export type Season = 'spring' | 'summer' | 'autumn' | 'winter' | 'all';
export type GarmentStatus = 'active' | 'archived';

export interface GarmentPhoto {
  id: string;
  url: string;
  position: number;
}

export interface Garment {
  id: string;
  ownerId: string;
  name: string;
  category: GarmentCategory;
  brand: string | null;
  size: string | null;
  materials: string | null;
  color: string | null;
  style: string | null;
  warmth: number | null;
  waterproof: boolean;
  description: string | null;
  season: Season;
  status: GarmentStatus;
  available: boolean;
  photos: GarmentPhoto[];
  createdAt: string;
  updatedAt: string;
  isFavorite?: boolean;
}

export type OutfitVisibility = 'private' | 'published';

/** Deliberately smaller than Garment: this is the API projection nested in an outfit. */
export interface OutfitGarmentProjection {
  id: string;
  name: string;
  category: GarmentCategory;
  color: string | null;
  photos: GarmentPhoto[];
}

export interface OutfitGarmentRef {
  garmentId: string;
  position: number;
  /** Present in API outfit responses; optional while legacy mock data remains in use. */
  garment?: OutfitGarmentProjection;
}

export interface Outfit {
  id: string;
  ownerId: string;
  name: string;
  occasion: string | null;
  visibility: OutfitVisibility;
  shareId: string | null;
  items: OutfitGarmentRef[];
  createdAt: string;
  updatedAt: string;
  isFavorite?: boolean;
}

export type FavoriteTarget = 'garment' | 'outfit';

export interface Favorite {
  userId: string;
  targetType: FavoriteTarget;
  targetId: string;
  createdAt: string;
}

export interface FavoriteGarmentProjection extends OutfitGarmentProjection {
  isFavorite: true;
}

export interface User {
  id: string;
  email: string;
  displayName: string;
}

export interface AuthSession {
  user: User;
  accessToken: string;
  refreshToken: string;
}

/** Current backend recommendation payload and a UI-compatible legacy representation. */
export interface RecommendationRuntime {
  weather: {
    temperatureCelsius: number;
    precipitationMm: number;
    windSpeedKph: number;
    observedAt: string;
  };
  recommendation: {
    occasion: 'casual' | 'work' | 'sport' | 'formal' | 'other';
    garmentIds: string[];
    summary: string;
  };
  garments: Pick<Garment, 'id' | 'category' | 'available' | 'status' | 'warmth' | 'waterproof'>[];
}

export interface RecommendationResult {
  garmentIds: string[];
  score: number;
  reasons: string[];
  fallback: boolean;
}
