import { z } from 'zod';

import { isoDateTimeSchema, uuidSchema } from './common.js';

export const favoriteTargetSchema = z.enum(['garment', 'outfit']);
export const favoriteSchema = z.object({
  userId: uuidSchema,
  targetType: favoriteTargetSchema,
  targetId: uuidSchema,
  createdAt: isoDateTimeSchema,
});
export const favoriteParamsSchema = z.object({
  target: favoriteTargetSchema,
  id: uuidSchema,
});

export type FavoriteTarget = z.infer<typeof favoriteTargetSchema>;
export type Favorite = z.infer<typeof favoriteSchema>;
export type FavoriteParams = z.infer<typeof favoriteParamsSchema>;
