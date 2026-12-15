import axios from 'axios';
import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { AppError } from './errorHandler.js';

const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export async function verifyTurnstile(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (env.NODE_ENV === 'test' && process.env.TEST_TURNSTILE !== 'true') {
      return next();
    }

    if (!env.TURNSTILE_SECRET_KEY) {
      return next();
    }

    const token = (req.body as { turnstileToken?: unknown } | undefined)?.turnstileToken;
    if (!token || typeof token !== 'string') {
      throw new AppError('Please complete the Cloudflare CAPTCHA verification.', 400);
    }

    const params = new URLSearchParams({
      secret: env.TURNSTILE_SECRET_KEY,
      response: token,
    });
    if (req.ip) {
      params.append('remoteip', req.ip);
    }

    const { data } = await axios.post<{ success?: boolean }>(
      TURNSTILE_VERIFY_URL,
      params.toString(),
      {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        timeout: 5000,
      }
    );

    if (!data?.success) {
      throw new AppError('Cloudflare CAPTCHA verification failed. Please try again.', 400);
    }

    return next();
  } catch (err) {
    if (err instanceof AppError) {
      return next(err);
    }
    return next(new AppError('Unable to verify Cloudflare CAPTCHA. Please try again.', 502));
  }
}
