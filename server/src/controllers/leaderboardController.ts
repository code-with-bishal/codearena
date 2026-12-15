import type { NextFunction, Request, Response } from 'express';
import { and, asc, count, desc, eq, ilike, inArray } from 'drizzle-orm';
import { getDb, schema } from '../db/index.js';
import { getRedis } from '../config/redis.js';

export async function getLeaderboard(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const page = Math.max(1, Number.parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(String(req.query.limit || '20'), 10) || 20));
    const search = String(req.query.search || '').trim();

    const cacheKey = `leaderboard:p${page}:l${limit}:s${search.toLowerCase()}`;
    const redis = getRedis();
    const cached = await redis.get(cacheKey);
    if (cached) {
      return res.status(200).json(JSON.parse(cached));
    }

    const db = getDb();
    const condition = search
      ? and(eq(schema.users.role, 'user'), ilike(schema.users.name, `%${search}%`))
      : eq(schema.users.role, 'user');

    const [totalRow] = await db.select({ total: count() }).from(schema.users).where(condition);
    const total = Number(totalRow?.total || 0);

    const docs = await db
      .select({
        id: schema.users.id,
        name: schema.users.name,
        rating: schema.users.rating,
        wins: schema.users.wins,
        losses: schema.users.losses,
        draws: schema.users.draws,
        createdAt: schema.users.createdAt,
      })
      .from(schema.users)
      .where(condition)
      .orderBy(desc(schema.users.rating), desc(schema.users.wins), asc(schema.users.createdAt))
      .limit(limit)
      .offset((page - 1) * limit);

    const userIds = docs.map((u) => u.id);
    const solvedCounts = new Map<string, number>();
    if (userIds.length > 0) {
      const solvedRows = await db
        .select({
          userId: schema.userSolvedProblems.userId,
          cnt: count(),
        })
        .from(schema.userSolvedProblems)
        .where(inArray(schema.userSolvedProblems.userId, userIds))
        .groupBy(schema.userSolvedProblems.userId);

      for (const row of solvedRows) {
        solvedCounts.set(row.userId, Number(row.cnt));
      }
    }

    const users = docs.map((u, idx) => {
      const matchesPlayed = (u.wins || 0) + (u.losses || 0) + (u.draws || 0);
      const winRate = matchesPlayed > 0 ? Math.round(((u.wins || 0) / matchesPlayed) * 100) : 0;
      return {
        rank: (page - 1) * limit + idx + 1,
        id: u.id,
        _id: u.id,
        name: u.name,
        rating: u.rating,
        wins: u.wins,
        losses: u.losses,
        draws: u.draws,
        matchesPlayed,
        winRate,
        solvedCount: solvedCounts.get(u.id) || 0,
      };
    });

    const responsePayload = {
      users,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };

    await redis.set(cacheKey, JSON.stringify(responsePayload), 30).catch(() => {});

    return res.status(200).json(responsePayload);
  } catch (err) {
    return next(err);
  }
}
