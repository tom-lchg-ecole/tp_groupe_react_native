import { ApiError } from '../../shared/http.js';
import type { Outfit } from '../outfits/service.js';

export type FavoriteTarget = 'garment' | 'outfit';
export type Favorite = { userId: string; targetType: FavoriteTarget; targetId: string; createdAt: Date };
export type FavoriteListQuery = { cursor?: string; limit: number };
export type FavoriteGarment = {
  id: string;
  name: string;
  category: string;
  color: string | null;
  photos: Array<{ id: string; url: string; position: number }>;
  isFavorite: true;
};

export interface FavoritesRepository {
  /** Checks that a user can see/favorite this resource without exposing a foreign private record. */
  isFavoritable(userId: string, target: FavoriteTarget, id: string): Promise<boolean>;
  add(userId: string, target: FavoriteTarget, id: string): Promise<Favorite>;
  remove(userId: string, target: FavoriteTarget, id: string): Promise<void>;
  listGarments(userId: string, query: FavoriteListQuery): Promise<{ items: FavoriteGarment[]; nextCursor?: string }>;
  listOutfits(userId: string, query: FavoriteListQuery): Promise<{ items: Outfit[]; nextCursor?: string }>;
}

export class FavoritesService {
  public constructor(private readonly repository: FavoritesRepository) {}

  private async assertFavoritable(userId: string, target: FavoriteTarget, id: string): Promise<void> {
    if (!(await this.repository.isFavoritable(userId, target, id))) {
      throw new ApiError(404, 'NOT_FOUND', 'Resource not found.');
    }
  }

  /** The repository uses a compound unique key/upsert, making repeated PUT calls idempotent. */
  public async add(userId: string, target: FavoriteTarget, id: string): Promise<Favorite> {
    await this.assertFavoritable(userId, target, id);
    return this.repository.add(userId, target, id);
  }

  /** Deleting a missing favorite is intentionally successful. */
  public async remove(userId: string, target: FavoriteTarget, id: string): Promise<void> {
    await this.assertFavoritable(userId, target, id);
    await this.repository.remove(userId, target, id);
  }

  public list(userId: string, target: FavoriteTarget, query: FavoriteListQuery) {
    return target === 'garment' ? this.repository.listGarments(userId, query) : this.repository.listOutfits(userId, query);
  }
}
