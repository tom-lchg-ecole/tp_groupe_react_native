import { z } from 'zod';

import { isoDateTimeSchema, uuidSchema } from './common.js';

export const outfitVisibilitySchema = z.enum(['private', 'published']);
export const outfitGarmentSchema = z.object({
  garmentId: uuidSchema,
  position: z.number().int().min(0),
});
export const outfitSchema = z.object({
  id: uuidSchema,
  ownerId: uuidSchema,
  name: z.string().trim().min(1).max(120),
  occasion: z.string().trim().max(120).nullable(),
  visibility: outfitVisibilitySchema,
  shareId: z.string().min(16).max(255).nullable(),
  items: z.array(outfitGarmentSchema).min(1).max(30),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
});
export const createOutfitSchema = outfitSchema.pick({ name: true, occasion: true, visibility: true })
  .extend({ garmentIds: z.array(uuidSchema).min(1).max(30).superRefine((ids, context) => {
    if (new Set(ids).size !== ids.length) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: 'Les vêtements doivent être uniques.' });
    }
  }) });
export const updateOutfitSchema = createOutfitSchema.partial();
export const shareOutfitSchema = z.object({ rotate: z.boolean().optional() });
export const shareIdParamsSchema = z.object({ shareId: z.string().min(16).max(255) });

export type OutfitVisibility = z.infer<typeof outfitVisibilitySchema>;
export type OutfitGarment = z.infer<typeof outfitGarmentSchema>;
export type Outfit = z.infer<typeof outfitSchema>;
export type CreateOutfitInput = z.infer<typeof createOutfitSchema>;
export type UpdateOutfitInput = z.infer<typeof updateOutfitSchema>;
export type ShareOutfitInput = z.infer<typeof shareOutfitSchema>;
