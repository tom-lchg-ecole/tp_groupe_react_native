import { Router, type Request, type Response } from 'express';

import { WeatherRateLimitError, WeatherUnavailableError, WeatherValidationError } from '../../infrastructure/weather/weather-client.js';
import { RecommendationService, type RecommendationOccasion } from './service.js';

const occasions = new Set<RecommendationOccasion>(['casual', 'work', 'sport', 'formal', 'other']);

export function createRecommendationRouter(service: RecommendationService): Router {
  const router = Router();
  router.get('/recommendations', async (request: Request, response: Response, next) => {
    try {
      const ownerId = (request as Request & { auth?: { id?: string } }).auth?.id;
      if (!ownerId) return response.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Authentication is required' } });
      const lat = Number(request.query.lat);
      const lon = Number(request.query.lon);
      const occasion = request.query.occasion as RecommendationOccasion;
      if (!occasions.has(occasion)) return response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'A valid occasion is required' } });
      const result = await service.recommend(ownerId, { lat, lon }, occasion, request.ip);
      return response.json({ data: result });
    } catch (error) {
      if (error instanceof WeatherValidationError) return response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: error.message } });
      if (error instanceof WeatherRateLimitError) return response.status(429).json({ error: { code: 'RATE_LIMITED', message: 'Too many weather requests' } });
      if (error instanceof WeatherUnavailableError) return response.status(503).json({ error: { code: 'WEATHER_UNAVAILABLE', message: 'Weather is temporarily unavailable' } });
      return next(error);
    }
  });
  return router;
}
