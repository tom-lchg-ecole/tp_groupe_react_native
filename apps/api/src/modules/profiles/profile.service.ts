import { ApiError } from '../../shared/http.js';
import type { ProfileAggregate, ProfileRepository } from './profile.repository.js';
import type { UpdateProfileInput } from './profile.schemas.js';

export class ProfileService {
  public constructor(private readonly repository: ProfileRepository) {}

  public async get(userId: string): Promise<ProfileAggregate> {
    const profile = await this.repository.getAggregate(userId);
    if (!profile) throw new ApiError(404, 'NOT_FOUND', 'Profile not found.');
    return profile;
  }

  public async update(userId: string, input: UpdateProfileInput): Promise<ProfileAggregate> {
    const profile = await this.repository.updateDisplayName(userId, input.displayName);
    if (!profile) throw new ApiError(404, 'NOT_FOUND', 'Profile not found.');
    return profile;
  }
}
