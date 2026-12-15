import type { NextFunction, Request, Response } from 'express';
import { count, eq, gte, sql } from 'drizzle-orm';
import { getDb, schema } from '../db/index.js';
import { getRedis } from '../config/redis.js';
import { getSocketServer } from '../services/matchManager.js';

export async function recordVisit(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const rawId = typeof req.body?.visitorId === 'string' ? req.body.visitorId.trim() : '';
    const visitorId = rawId.slice(0, 64);
    const now = new Date();
    const db = getDb();

    await db
      .insert(schema.siteMetrics)
      .values({ key: 'global', totalVisits: 1 })
      .onConflictDoUpdate({
        target: schema.siteMetrics.key,
        set: { totalVisits: sql`${schema.siteMetrics.totalVisits} + 1` },
      });

    if (visitorId) {
      await db
        .insert(schema.visitors)
        .values({
          visitorId,
          firstSeenAt: now,
          lastSeenAt: now,
          visitCount: 1,
        })
        .onConflictDoUpdate({
          target: schema.visitors.visitorId,
          set: {
            lastSeenAt: now,
            visitCount: sql`${schema.visitors.visitCount} + 1`,
          },
        });
    }

    await getRedis().del('analytics:summary').catch(() => {});
    return res.status(200).json({ ok: true });
  } catch (err) {
    return next(err);
  }
}

export async function getAnalyticsSummary(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const liveOnline = getSocketServer()?.engine?.clientsCount || 0;
    const redis = getRedis();
    const cached = await redis.get('analytics:summary');
    if (cached) {
      return res.status(200).json({ ...JSON.parse(cached), liveOnline });
    }

    const db = getDb();
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const [
      [siteMetric],
      [uniqueVisitorsRow],
      [visitors24hRow],
      [registeredUsersRow],
      [activeUsers24hRow],
      [completedDuelsRow],
      [totalSubmissionsRow],
    ] = await Promise.all([
      db
        .select({ totalVisits: schema.siteMetrics.totalVisits })
        .from(schema.siteMetrics)
        .where(eq(schema.siteMetrics.key, 'global'))
        .limit(1),
      db.select({ total: count() }).from(schema.visitors),
      db
        .select({ total: count() })
        .from(schema.visitors)
        .where(gte(schema.visitors.lastSeenAt, oneDayAgo)),
      db.select({ total: count() }).from(schema.users),
      db
        .select({ total: count() })
        .from(schema.users)
        .where(gte(schema.users.lastActiveAt, oneDayAgo)),
      db
        .select({ total: count() })
        .from(schema.matches)
        .where(eq(schema.matches.status, 'completed')),
      db.select({ total: count() }).from(schema.submissions),
    ]);

    const summary = {
      uniqueVisitors: Number(uniqueVisitorsRow?.total || 0),
      totalVisits: siteMetric?.totalVisits || 0,
      visitors24h: Number(visitors24hRow?.total || 0),
      registeredUsers: Number(registeredUsersRow?.total || 0),
      activeUsers24h: Number(activeUsers24hRow?.total || 0),
      completedDuels: Number(completedDuelsRow?.total || 0),
      totalSubmissions: Number(totalSubmissionsRow?.total || 0),
    };

    await redis.set('analytics:summary', JSON.stringify(summary), 10).catch(() => {});

    return res.status(200).json({ ...summary, liveOnline });
  } catch (err) {
    return next(err);
  }
}
