import { z } from 'zod';

import { uuidSchema } from './common.js';
import { weatherQuerySchema, weatherSchema } from './weather.js';

export const recommendationQuerySchema = weatherQuerySchema;
export const recommendationSchema = z.object({
  garmentIds: z.array(uuidSchema).min(1).max(30),
  score: z.number().finite().min(0).max(1),
  reasons: z.array(z.string().min(1).max(500)).min(1).max(10),
  fallback: z.boolean(),
  weather: weatherSchema.optional(),
});

export type RecommendationQuery = z.infer<typeof recommendationQuerySchema>;
export type Recommendation = z.infer<typeof recommendationSchema>;
