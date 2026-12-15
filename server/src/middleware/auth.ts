import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { eq } from 'drizzle-orm';
import { env } from '../config/env.js';
import { getDb, schema } from '../db/index.js';
import { isValidUuid, toSafeUser } from '../db/helpers.js';

interface JwtPayload {
  sub: string;
}

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const token = header.slice(7).trim();
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const payload = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    if (!payload.sub || !isValidUuid(payload.sub)) {
      return res.status(401).json({ error: 'Invalid authentication token' });
    }

    const db = getDb();
    const [user] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.id, payload.sub))
      .limit(1);

    if (!user) {
      return res.status(401).json({ error: 'User account no longer exists' });
    }

    req.user = await toSafeUser(user);
    return next();
  } catch (err) {
    return next(err);
  }
}

export async function optionalAuthenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      req.user = null;
      return next();
    }
    const token = header.slice(7).trim();
    if (!token) {
      req.user = null;
      return next();
    }
    const payload = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    if (!payload.sub || !isValidUuid(payload.sub)) {
      req.user = null;
      return next();
    }
    const db = getDb();
    const [user] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.id, payload.sub))
      .limit(1);

    req.user = user ? await toSafeUser(user) : null;
    return next();
  } catch {
    req.user = null;
    return next();
  }
}
