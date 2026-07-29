export interface ProfileAggregate {
  id: string;
  email: string;
  displayName: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProfileRepository {
  getAggregate(userId: string): Promise<ProfileAggregate | null>;
  updateDisplayName(userId: string, displayName: string): Promise<ProfileAggregate | null>;
}
