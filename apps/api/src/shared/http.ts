import type { ErrorRequestHandler, NextFunction, Request, RequestHandler, Response } from 'express';
import { randomUUID } from 'node:crypto';
import { ZodError } from 'zod';

export const REQUEST_ID_HEADER = 'x-request-id';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;

  public constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const requestId: RequestHandler = (request, response, next) => {
  const incoming = request.header(REQUEST_ID_HEADER);
  const value = incoming && /^[a-zA-Z0-9._-]{1,128}$/.test(incoming) ? incoming : randomUUID();
  response.locals.requestId = value;
  response.setHeader(REQUEST_ID_HEADER, value);
  next();
};

export const asyncHandler = (
  handler: (request: Request, response: Response, next: NextFunction) => Promise<unknown>,
): RequestHandler => (request, response, next) => {
  void handler(request, response, next).catch(next);
};

export const notFoundHandler: RequestHandler = (_request, response) => {
  throw new ApiError(404, 'NOT_FOUND', 'Resource not found.');
};

export const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  const requestId = response.locals.requestId ?? randomUUID();
  const apiError = error instanceof ApiError
    ? error
    : error instanceof ZodError
      ? new ApiError(422, 'VALIDATION_ERROR', 'Request data is invalid.', error.flatten())
      : new ApiError(500, 'INTERNAL_ERROR', 'An unexpected error occurred.');

  response.status(apiError.status).json({
    error: {
      code: apiError.code,
      message: apiError.message,
      ...(apiError.details === undefined ? {} : { details: apiError.details }),
      requestId,
    },
  });
};
