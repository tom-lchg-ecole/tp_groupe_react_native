import { z } from 'zod';

import { isoDateTimeSchema, uuidSchema } from './common.js';

export const displayNameSchema = z.string().trim().min(1).max(80);
export const userSchema = z.object({
  id: uuidSchema,
  email: z.string().email(),
  displayName: displayNameSchema,
});
export const profileSchema = userSchema.extend({
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
});
export const updateProfileSchema = z.object({ displayName: displayNameSchema });

export type User = z.infer<typeof userSchema>;
export type Profile = z.infer<typeof profileSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
