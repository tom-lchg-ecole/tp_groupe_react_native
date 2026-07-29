import { randomBytes } from 'node:crypto';

import { ApiError } from '../../shared/http.js';
import type { Outfit } from '../outfits/service.js';

export interface SharingRepository {
  transaction<T>(operation: (repository: SharingRepository) => Promise<T>): Promise<T>;
  findOwned(id: string, ownerId: string): Promise<Outfit | null>;
  /** Must update visibility and shareId in the same database write. */
  publish(id: string, ownerId: string, shareId: string): Promise<Outfit | null>;
  /** Clears shareId in the same write that makes the outfit private. */
  unpublish(id: string, ownerId: string): Promise<Outfit | null>;
  findPublishedByShareId(shareId: string): Promise<Outfit | null>;
}

const newShareId = () => randomBytes(24).toString('base64url');

/** Ownership is deliberately checked before publishing to avoid leaking another user's resource. */
export class SharingService {
  public constructor(private readonly repository: SharingRepository) {}

  public publish(ownerId: string, outfitId: string, rotate = false): Promise<Outfit> {
    return this.repository.transaction(async (repository) => {
      const current = await repository.findOwned(outfitId, ownerId);
      if (!current) throw new ApiError(404, 'NOT_FOUND', 'Outfit not found.');
      const shareId = !rotate && current.visibility === 'published' && current.shareId ? current.shareId : newShareId();
      const outfit = await repository.publish(outfitId, ownerId, shareId);
      if (!outfit) throw new ApiError(404, 'NOT_FOUND', 'Outfit not found.');
      return outfit;
    });
  }

  public unpublish(ownerId: string, outfitId: string): Promise<Outfit> {
    return this.repository.transaction(async (repository) => {
      if (!(await repository.findOwned(outfitId, ownerId))) throw new ApiError(404, 'NOT_FOUND', 'Outfit not found.');
      const outfit = await repository.unpublish(outfitId, ownerId);
      if (!outfit) throw new ApiError(404, 'NOT_FOUND', 'Outfit not found.');
      return outfit;
    });
  }

  /** Publishing always replaces the token, so a previous public link is invalid immediately. */
  public rotate(ownerId: string, outfitId: string): Promise<Outfit> {
    return this.publish(ownerId, outfitId, true);
  }

  public async getPublic(shareId: string): Promise<Outfit> {
    const outfit = await this.repository.findPublishedByShareId(shareId);
    if (!outfit) throw new ApiError(404, 'NOT_FOUND', 'Shared outfit not found.');
    return outfit;
  }
}
