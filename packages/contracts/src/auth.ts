import { z } from 'zod';

import { userSchema } from './profiles.js';

export const emailSchema = z.string().trim().toLowerCase().email().max(254);
export const passwordSchema = z.string().min(8).max(128);
export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  displayName: z.string().trim().min(1).max(80),
});
export const loginSchema = z.object({ email: emailSchema, password: passwordSchema });
export const refreshTokenSchema = z.string().min(1).max(4096);
export const refreshSchema = z.object({ refreshToken: refreshTokenSchema });
export const logoutSchema = z.object({ refreshToken: refreshTokenSchema.optional() });
export const changePasswordSchema = z.object({
  currentPassword: passwordSchema,
  newPassword: passwordSchema,
});
export const authSessionSchema = z.object({
  user: userSchema,
  accessToken: z.string().min(1),
  refreshToken: refreshTokenSchema,
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshInput = z.infer<typeof refreshSchema>;
export type LogoutInput = z.infer<typeof logoutSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type AuthSession = z.infer<typeof authSessionSchema>;
