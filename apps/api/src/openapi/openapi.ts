import { OpenAPIRegistry, OpenApiGeneratorV3, extendZodWithOpenApi } from '@asteasolutions/zod-to-openapi';
import {
  apiErrorSchema, apiResponseSchema, authSessionSchema, changePasswordSchema, createGarmentSchema, createOutfitSchema,
  favoriteParamsSchema, favoriteSchema, garmentFiltersSchema, garmentPhotoSchema, garmentSchema, healthSchema,
  idParamsSchema, loginSchema, paginatedResponseSchema, paginationQuerySchema, profileSchema, recommendationQuerySchema,
  recommendationSchema, refreshSchema, registerSchema, shareIdParamsSchema, shareOutfitSchema, updateGarmentSchema,
  updateOutfitSchema, updateProfileSchema, uploadGarmentPhotoSchema,
} from '@projet-dressing/contracts';
import type { Express } from 'express';
import swaggerUi from 'swagger-ui-express';
import { z } from 'zod';

extendZodWithOpenApi(z);

const registry = new OpenAPIRegistry();
const security = [{ bearerAuth: [] }];
const noContent = { 204: { description: 'No content' } };
const errors = {
  400: { description: 'Invalid request', content: { 'application/json': { schema: apiErrorSchema } } },
  401: { description: 'Authentication required', content: { 'application/json': { schema: apiErrorSchema } } },
  404: { description: 'Resource not found', content: { 'application/json': { schema: apiErrorSchema } } },
  409: { description: 'Conflict', content: { 'application/json': { schema: apiErrorSchema } } },
  422: { description: 'Validation or business rule error', content: { 'application/json': { schema: apiErrorSchema } } },
  429: { description: 'Rate limited', content: { 'application/json': { schema: apiErrorSchema } } },
  500: { description: 'Unexpected error', content: { 'application/json': { schema: apiErrorSchema } } },
};
const json = (schema: z.ZodTypeAny, description = 'Success') => ({ description, content: { 'application/json': { schema } } });
const id = { params: idParamsSchema };
const secured = <T extends Record<string, unknown>>(operation: T) => ({ ...operation, security });

registry.register('ApiError', apiErrorSchema);
registry.register('AuthSession', authSessionSchema);
registry.register('Profile', profileSchema);
registry.register('Garment', garmentSchema);
registry.register('GarmentPhoto', garmentPhotoSchema);
registry.register('Outfit', z.object({ id: z.string().uuid(), name: z.string(), visibility: z.enum(['private', 'published']) }).passthrough());
registry.register('Favorite', favoriteSchema);
registry.register('Recommendation', recommendationSchema);
registry.register('Health', healthSchema);

registry.registerPath({ method: 'get', path: '/health/live', summary: 'Liveness probe', tags: ['Health'], responses: { 200: json(healthSchema) } });
registry.registerPath({ method: 'get', path: '/health/ready', summary: 'Readiness probe', tags: ['Health'], responses: { 200: json(healthSchema), 503: errors[500] } });

registry.registerPath({ method: 'post', path: '/api/v1/auth/register', summary: 'Register', tags: ['Auth'], request: { body: { content: { 'application/json': { schema: registerSchema } } } }, responses: { 201: json(authSessionSchema), 409: errors[409], 422: errors[422], 429: errors[429] } });
registry.registerPath({ method: 'post', path: '/api/v1/auth/login', summary: 'Login', tags: ['Auth'], request: { body: { content: { 'application/json': { schema: loginSchema } } } }, responses: { 200: json(authSessionSchema), 401: errors[401], 422: errors[422], 429: errors[429] } });
registry.registerPath({ method: 'post', path: '/api/v1/auth/refresh', summary: 'Rotate refresh token', tags: ['Auth'], request: { body: { content: { 'application/json': { schema: refreshSchema } } } }, responses: { 200: json(authSessionSchema), 401: errors[401], 422: errors[422], 429: errors[429] } });
registry.registerPath({ method: 'post', path: '/api/v1/auth/logout', summary: 'Logout', tags: ['Auth'], security, responses: { ...noContent, 401: errors[401] } });
registry.registerPath({ method: 'post', path: '/api/v1/auth/change-password', summary: 'Change password', tags: ['Auth'], security, request: { body: { content: { 'application/json': { schema: changePasswordSchema } } } }, responses: { ...noContent, 401: errors[401], 422: errors[422] } });
registry.registerPath({ method: 'delete', path: '/api/v1/auth/account', summary: 'Delete account', tags: ['Auth'], security, responses: { ...noContent, 401: errors[401] } });

registry.registerPath({ method: 'get', path: '/api/v1/profiles', summary: 'Get profile', tags: ['Profiles'], security, responses: { 200: json(apiResponseSchema(profileSchema)), ...errors } });
registry.registerPath({ method: 'patch', path: '/api/v1/profiles', summary: 'Update profile', tags: ['Profiles'], security, request: { body: { content: { 'application/json': { schema: updateProfileSchema } } } }, responses: { 200: json(apiResponseSchema(profileSchema)), ...errors } });

registry.registerPath({ method: 'get', path: '/api/v1/garments', summary: 'List garments', tags: ['Garments'], security, request: { query: paginationQuerySchema.merge(garmentFiltersSchema) }, responses: { 200: json(paginatedResponseSchema(garmentSchema)), ...errors } });
registry.registerPath({ method: 'post', path: '/api/v1/garments', summary: 'Create garment', tags: ['Garments'], security, request: { body: { content: { 'application/json': { schema: createGarmentSchema } } } }, responses: { 201: json(apiResponseSchema(garmentSchema)), ...errors } });
for (const method of ['get', 'patch', 'delete'] as const) registry.registerPath({ method, path: '/api/v1/garments/{id}', summary: `${method.toUpperCase()} garment`, tags: ['Garments'], security, request: method === 'patch' ? { ...id, body: { content: { 'application/json': { schema: updateGarmentSchema } } } } : id, responses: method === 'delete' ? { ...noContent, ...errors } : { 200: json(apiResponseSchema(garmentSchema)), ...errors } });

const garmentId = z.object({ garmentId: z.string().uuid() });
registry.registerPath({ method: 'get', path: '/api/v1/garments/{garmentId}/photos', summary: 'List garment photos', tags: ['Photos'], security, request: { params: garmentId }, responses: { 200: json(apiResponseSchema(z.array(garmentPhotoSchema))), ...errors } });
registry.registerPath({ method: 'post', path: '/api/v1/garments/{garmentId}/photos/presign', summary: 'Create photo upload URL', tags: ['Photos'], security, request: { params: garmentId, body: { content: { 'application/json': { schema: uploadGarmentPhotoSchema } } } }, responses: { 201: json(apiResponseSchema(z.object({ objectKey: z.string(), uploadUrl: z.string().url(), expiresIn: z.number().int() }))), ...errors } });
registry.registerPath({ method: 'post', path: '/api/v1/garments/{garmentId}/photos/confirm', summary: 'Confirm photo upload', tags: ['Photos'], security, request: { params: garmentId, body: { content: { 'application/json': { schema: uploadGarmentPhotoSchema.extend({ objectKey: z.string() }) } } } }, responses: { 201: json(apiResponseSchema(garmentPhotoSchema)), ...errors } });
registry.registerPath({ method: 'delete', path: '/api/v1/garments/{garmentId}/photos/{photoId}', summary: 'Delete garment photo', tags: ['Photos'], security, request: { params: garmentId.merge(z.object({ photoId: z.string().uuid() })) }, responses: { ...noContent, ...errors } });

registry.registerPath({ method: 'get', path: '/api/v1/outfits', summary: 'List outfits', tags: ['Outfits'], security, request: { query: paginationQuerySchema }, responses: { 200: json(paginatedResponseSchema(z.object({ id: z.string().uuid(), name: z.string() }).passthrough())), ...errors } });
registry.registerPath({ method: 'post', path: '/api/v1/outfits', summary: 'Create outfit', tags: ['Outfits'], security, request: { body: { content: { 'application/json': { schema: createOutfitSchema } } } }, responses: { 201: json(z.object({ data: z.object({ id: z.string().uuid() }).passthrough() })), ...errors } });
for (const method of ['get', 'patch', 'delete'] as const) registry.registerPath({ method, path: '/api/v1/outfits/{id}', summary: `${method.toUpperCase()} outfit`, tags: ['Outfits'], security, request: method === 'patch' ? { ...id, body: { content: { 'application/json': { schema: updateOutfitSchema } } } } : id, responses: method === 'delete' ? { ...noContent, ...errors } : { 200: json(z.object({ data: z.object({ id: z.string().uuid() }).passthrough() })), ...errors } });
registry.registerPath({ method: 'post', path: '/api/v1/outfits/{id}/share', summary: 'Publish outfit', tags: ['Sharing'], security, request: { ...id, body: { content: { 'application/json': { schema: shareOutfitSchema } } } }, responses: { 200: json(z.object({ data: z.unknown() })), ...errors } });
registry.registerPath({ method: 'delete', path: '/api/v1/outfits/{id}/share', summary: 'Unpublish outfit', tags: ['Sharing'], security, request: id, responses: { 200: json(z.object({ data: z.unknown() })), ...errors } });
registry.registerPath({ method: 'post', path: '/api/v1/outfits/{id}/share/rotate', summary: 'Rotate public link', tags: ['Sharing'], security, request: id, responses: { 200: json(z.object({ data: z.unknown() })), ...errors } });
registry.registerPath({ method: 'get', path: '/api/v1/shared/{shareId}', summary: 'Get public outfit', tags: ['Sharing'], request: { params: shareIdParamsSchema }, responses: { 200: json(z.object({ data: z.unknown() })), 404: errors[404] } });

registry.registerPath({ method: 'get', path: '/api/v1/favorites', summary: 'List favorites', tags: ['Favorites'], security, request: { query: paginationQuerySchema.extend({ target: z.enum(['garment', 'outfit']) }) }, responses: { 200: json(paginatedResponseSchema(favoriteSchema)), ...errors } });
registry.registerPath({ method: 'put', path: '/api/v1/favorites/{target}/{id}', summary: 'Favorite resource', tags: ['Favorites'], security, request: { params: favoriteParamsSchema }, responses: { 200: json(apiResponseSchema(favoriteSchema)), ...errors } });
registry.registerPath({ method: 'delete', path: '/api/v1/favorites/{target}/{id}', summary: 'Unfavorite resource', tags: ['Favorites'], security, request: { params: favoriteParamsSchema }, responses: { ...noContent, ...errors } });
registry.registerPath({ method: 'get', path: '/api/v1/recommendations', summary: 'Weather-aware recommendations', tags: ['Recommendations'], security, request: { query: recommendationQuerySchema }, responses: { 200: json(apiResponseSchema(recommendationSchema)), ...errors, 503: { description: 'Weather provider unavailable', content: { 'application/json': { schema: apiErrorSchema } } } } });

export const openApiDocument = new OpenApiGeneratorV3(registry.definitions).generateDocument({ openapi: '3.0.3', info: { title: 'Dressing API', version: 'v1' }, servers: [{ url: '/' }] });

export function registerOpenApi(app: Express): void {
  app.get('/openapi.json', (_request, response) => response.json(openApiDocument));
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiDocument, { explorer: true }));
}
