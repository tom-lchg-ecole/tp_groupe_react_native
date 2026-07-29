import { z } from 'zod';

import { isoDateTimeSchema, uuidSchema } from './common.js';

export const garmentCategorySchema = z.enum([
  'top', 'bottom', 'dress', 'outerwear', 'shoes', 'accessory',
]);
export const seasonSchema = z.enum(['spring', 'summer', 'autumn', 'winter', 'all']);
export const garmentStatusSchema = z.enum(['active', 'archived']);
export const garmentPhotoSchema = z.object({
  id: uuidSchema,
  url: z.string().url(),
  position: z.number().int().min(0),
});
export const garmentSchema = z.object({
  id: uuidSchema,
  ownerId: uuidSchema,
  name: z.string().trim().min(1).max(120),
  category: garmentCategorySchema,
  brand: z.string().trim().max(100).nullable(),
  size: z.string().trim().max(50).nullable(),
  materials: z.string().trim().max(500).nullable(),
  color: z.string().trim().max(100).nullable(),
  style: z.string().trim().max(100).nullable(),
  warmth: z.number().int().min(0).max(5).nullable(),
  waterproof: z.boolean(),
  description: z.string().trim().max(2_000).nullable(),
  season: seasonSchema,
  status: garmentStatusSchema,
  available: z.boolean(),
  photos: z.array(garmentPhotoSchema),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
});
export const createGarmentSchema = garmentSchema.pick({
  name: true, category: true, brand: true, size: true, materials: true, color: true,
  style: true, warmth: true, waterproof: true, description: true, season: true, available: true,
});
export const updateGarmentSchema = createGarmentSchema.partial().extend({
  status: garmentStatusSchema.optional(),
});
export const garmentFiltersSchema = z.object({
  search: z.string().trim().min(1).max(120).optional(),
  category: garmentCategorySchema.optional(),
  status: garmentStatusSchema.optional(),
  season: seasonSchema.optional(),
  color: z.string().trim().min(1).max(100).optional(),
  available: z.coerce.boolean().optional(),
});
export const uploadGarmentPhotoSchema = z.object({
  fileName: z.string().trim().min(1).max(255),
  contentType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  size: z.number().int().positive().max(20 * 1024 * 1024),
});

export type GarmentCategory = z.infer<typeof garmentCategorySchema>;
export type Season = z.infer<typeof seasonSchema>;
export type GarmentStatus = z.infer<typeof garmentStatusSchema>;
export type GarmentPhoto = z.infer<typeof garmentPhotoSchema>;
export type Garment = z.infer<typeof garmentSchema>;
export type CreateGarmentInput = z.infer<typeof createGarmentSchema>;
export type UpdateGarmentInput = z.infer<typeof updateGarmentSchema>;
export type GarmentFilters = z.infer<typeof garmentFiltersSchema>;
export type UploadGarmentPhotoInput = z.infer<typeof uploadGarmentPhotoSchema>;
