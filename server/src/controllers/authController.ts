import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';
import { eq, or } from 'drizzle-orm';
import { z } from 'zod';
import { env } from '../config/env.js';
import { getRedis } from '../config/redis.js';
import { getDb, schema } from '../db/index.js';
import { toSafeUser } from '../db/helpers.js';
import { AppError } from '../middleware/errorHandler.js';
import { verifyGoogleIdToken } from '../services/googleAuthService.js';

const strongPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password is too long')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character');

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60, 'Name is too long'),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: strongPasswordSchema,
  turnstileToken: z.string().optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
  turnstileToken: z.string().optional(),
});

export const googleAuthSchema = z.object({
  idToken: z.string().min(1, 'Google credential is required'),
  turnstileToken: z.string().optional(),
});

function signToken(user: { id: string; role: string }): string {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] }
  );
}

export async function register(req: Request, res: Response, next: NextFunction): Promise<Response | void> {
  try {
    const { name, email, password } = req.body as z.infer<typeof registerSchema>;
    const db = getDb();

    const [existing] = await db
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(eq(schema.users.email, email))
      .limit(1);

    if (existing) {
      throw new AppError('An account with this email already exists', 409);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [user] = await db
      .insert(schema.users)
      .values({
        name,
        email,
        passwordHash,
        role: 'user',
      })
      .returning();

    const token = signToken(user);
    return res.status(201).json({
      token,
      user: await toSafeUser(user),
    });
  } catch (err) {
    return next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<Response | void> {
  try {
    const { email, password } = req.body as z.infer<typeof loginSchema>;
    const db = getDb();
    const redis = getRedis();
    const enforceLockout = env.NODE_ENV !== 'test' || process.env.TEST_RATE_LIMIT === 'true';

    if (enforceLockout) {
      const locked = await redis.get(`auth:lock:${email}`);
      if (locked) {
        throw new AppError(
          'Too many failed login attempts. Please try again in 15 minutes.',
          429
        );
      }
    }

    const [user] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, email))
      .limit(1);

    if (!user) {
      if (enforceLockout) {
        const fails = await redis.incrWithExpiry(`auth:fail:${email}`, 900);
        if (fails >= 5) {
          await redis.set(`auth:lock:${email}`, '1', 900);
        }
      }
      throw new AppError('Invalid email or password', 401);
    }

    if (!user.passwordHash) {
      throw new AppError('This account uses Google Sign-In. Please continue with Google.', 401);
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      if (enforceLockout) {
        const fails = await redis.incrWithExpiry(`auth:fail:${email}`, 900);
        if (fails >= 5) {
          await redis.set(`auth:lock:${email}`, '1', 900);
        }
      }
      throw new AppError('Invalid email or password', 401);
    }

    if (enforceLockout) {
      await redis.del(`auth:fail:${email}`, `auth:lock:${email}`);
    }

    const token = signToken(user);
    return res.status(200).json({
      token,
      user: await toSafeUser(user),
    });
  } catch (err) {
    return next(err);
  }
}

export async function googleAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const { idToken } = req.body as z.infer<typeof googleAuthSchema>;
    const profile = await verifyGoogleIdToken(idToken);
    const db = getDb();

    let [user] = await db
      .select()
      .from(schema.users)
      .where(or(eq(schema.users.googleId, profile.googleId), eq(schema.users.email, profile.email)))
      .limit(1);

    if (user) {
      const updates: Partial<typeof schema.users.$inferInsert> = {};
      if (!user.googleId) updates.googleId = profile.googleId;
      if (!user.avatar && profile.avatar) updates.avatar = profile.avatar;
      if (Object.keys(updates).length > 0) {
        updates.updatedAt = new Date();
        const [updated] = await db
          .update(schema.users)
          .set(updates)
          .where(eq(schema.users.id, user.id))
          .returning();
        user = updated;
      }
    } else {
      const baseName = profile.name || profile.email.split('@')[0] || 'Coder';
      const safeName = baseName.length < 2 ? `${baseName}_dev` : baseName.slice(0, 60);

      const [inserted] = await db
        .insert(schema.users)
        .values({
          name: safeName,
          email: profile.email,
          googleId: profile.googleId,
          avatar: profile.avatar,
          authProvider: 'google',
          role: 'user',
        })
        .returning();
      user = inserted;
    }

    const token = signToken(user);
    return res.status(200).json({
      token,
      user: await toSafeUser(user),
    });
  } catch (err) {
    return next(err);
  }
}

export async function getMe(req: Request, res: Response): Promise<Response> {
  return res.status(200).json({
    user: req.user,
  });
}
