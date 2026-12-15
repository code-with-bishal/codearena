import type { NextFunction, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { getRedis } from '../config/redis.js';

const shouldSkipInTest = () => env.NODE_ENV === 'test' && process.env.TEST_RATE_LIMIT !== 'true';

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skip: shouldSkipInTest,
  message: {
    error: 'Too many authentication attempts. Please try again in 15 minutes.',
  },
});

function createRedisRateLimiter({
  prefix,
  windowSec,
  max,
  errorMessage,
}: {
  prefix: string;
  windowSec: number;
  max: number;
  errorMessage: string;
}) {
  return async (req: Request, res: Response, next: NextFunction): Promise<Response | void> => {
    if (shouldSkipInTest()) {
      return next();
    }
    try {
      const identity = req.user?.id || req.ip || 'anonymous';
      const key = `ratelimit:${prefix}:${identity}`;
      const count = await getRedis().incrWithExpiry(key, windowSec);
      if (count > max) {
        return res.status(429).json({ error: errorMessage });
      }
      return next();
    } catch {
      return next();
    }
  };
}

export const submissionBurstLimiter = createRedisRateLimiter({
  prefix: 'sub_burst',
  windowSec: 3,
  max: 1,
  errorMessage: 'Please wait at least 3 seconds between code executions.',
});

export const submissionWindowLimiter = createRedisRateLimiter({
  prefix: 'sub_window',
  windowSec: 5 * 60,
  max: 20,
  errorMessage: 'Submission rate limit reached (max 20 per 5 minutes). Please slow down.',
});
