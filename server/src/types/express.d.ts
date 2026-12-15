import type { UserPublic } from '../../../shared/types.js';

declare global {
  namespace Express {
    interface Request {
      user?: UserPublic | null;
    }
  }
}

export {};
