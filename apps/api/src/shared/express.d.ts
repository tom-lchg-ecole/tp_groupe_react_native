import type { AuthenticatedUser } from './authenticated-request.js';

declare global {
  namespace Express {
    interface Request {
      auth: AuthenticatedUser;
    }
  }
}

export {};
