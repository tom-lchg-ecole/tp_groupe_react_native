import { z } from 'zod';

export const healthStatusSchema = z.enum(['ok', 'degraded', 'unavailable']);
export const healthSchema = z.object({
  status: healthStatusSchema,
  services: z.object({
    database: healthStatusSchema,
    storage: healthStatusSchema,
  }).partial().optional(),
});

export type HealthStatus = z.infer<typeof healthStatusSchema>;
export type Health = z.infer<typeof healthSchema>;
