import { z } from 'zod';

import { isoDateTimeSchema } from './common.js';

export const coordinatesSchema = z.object({
  lat: z.coerce.number().finite().min(-90).max(90),
  lon: z.coerce.number().finite().min(-180).max(180),
});
export const weatherQuerySchema = coordinatesSchema.extend({
  occasion: z.string().trim().min(1).max(120).optional(),
});
export const weatherSchema = z.object({
  temperatureCelsius: z.number().finite().min(-100).max(100),
  precipitationProbability: z.number().finite().min(0).max(1),
  windSpeedKph: z.number().finite().min(0).max(500),
  weatherCode: z.string().min(1).max(100),
  observedAt: isoDateTimeSchema,
});

export type Coordinates = z.infer<typeof coordinatesSchema>;
export type WeatherQuery = z.infer<typeof weatherQuerySchema>;
export type Weather = z.infer<typeof weatherSchema>;
