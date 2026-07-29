import type { RequestHandler } from 'express';

import { ApiError } from '../shared/http.js';
import type { AuthenticatedRequest } from '../shared/authenticated-request.js';
import { verifyToken } from '../shared/tokens.js';

export interface AuthenticationOptions {
  accessTokenSecret: string;
}

export function authenticate(options: AuthenticationOptions): RequestHandler {
  return (request, _response, next) => {
    const authorization = request.header('authorization');
    const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : undefined;
    const claims = token ? verifyToken(token, options.accessTokenSecret, 'access') : null;
    if (!claims) return next(new ApiError(401, 'UNAUTHENTICATED', 'Authentication is required.'));

    (request as AuthenticatedRequest).auth = { id: claims.sub, sessionId: claims.sid };
    return next();
  };
}
