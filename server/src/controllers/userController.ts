import type { NextFunction, Request, Response } from 'express';
import { and, count, desc, eq, inArray } from 'drizzle-orm';
import { getDb, schema } from '../db/index.js';
import { isValidUuid } from '../db/helpers.js';
import { AppError } from '../middleware/errorHandler.js';

export async function getUserMatches(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const userId = String(req.params.id);
    if (!isValidUuid(userId)) {
      throw new AppError('Invalid user ID', 400);
    }

    const db = getDb();
    const [userExists] = await db
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(eq(schema.users.id, userId))
      .limit(1);

    if (!userExists) {
      throw new AppError('User not found', 404);
    }

    const page = Math.max(1, Number.parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(String(req.query.limit || '10'), 10) || 10));

    const [totalRow] = await db
      .select({ total: count() })
      .from(schema.matchPlayers)
      .innerJoin(schema.matches, eq(schema.matchPlayers.matchId, schema.matches.id))
      .where(and(eq(schema.matchPlayers.userId, userId), eq(schema.matches.status, 'completed')));

    const total = Number(totalRow?.total || 0);

    const userMatchRows = await db
      .select({
        match: schema.matches,
        problem: {
          id: schema.problems.id,
          title: schema.problems.title,
          difficulty: schema.problems.difficulty,
          tags: schema.problems.tags,
          slug: schema.problems.slug,
        },
      })
      .from(schema.matchPlayers)
      .innerJoin(schema.matches, eq(schema.matchPlayers.matchId, schema.matches.id))
      .leftJoin(schema.problems, eq(schema.matches.problemId, schema.problems.id))
      .where(and(eq(schema.matchPlayers.userId, userId), eq(schema.matches.status, 'completed')))
      .orderBy(desc(schema.matches.endTime), desc(schema.matches.createdAt))
      .limit(limit)
      .offset((page - 1) * limit);

    const matchIds = userMatchRows.map((r) => r.match.id);
    const allPlayers =
      matchIds.length > 0
        ? await db
            .select({
              player: schema.matchPlayers,
              user: {
                id: schema.users.id,
                name: schema.users.name,
                rating: schema.users.rating,
              },
            })
            .from(schema.matchPlayers)
            .innerJoin(schema.users, eq(schema.matchPlayers.userId, schema.users.id))
            .where(inArray(schema.matchPlayers.matchId, matchIds))
        : [];

    const playersByMatch = new Map<string, typeof allPlayers>();
    for (const row of allPlayers) {
      const list = playersByMatch.get(row.player.matchId) || [];
      list.push(row);
      playersByMatch.set(row.player.matchId, list);
    }

    const formatted = userMatchRows.map(({ match: m, problem }) => {
      const participants = playersByMatch.get(m.id) || [];
      const me = participants.find((p) => p.player.userId === userId)?.player;
      const opponentEntry = participants.find((p) => p.player.userId !== userId)?.user;

      let result: 'win' | 'loss' | 'draw' = 'draw';
      if (!m.isDraw && m.winnerId) {
        result = m.winnerId === userId ? 'win' : 'loss';
      }

      return {
        id: m.id,
        _id: m.id,
        roomCode: m.roomCode,
        mode: m.mode,
        problem: problem?.id ? { ...problem, _id: problem.id } : null,
        opponent: opponentEntry
          ? {
              id: opponentEntry.id,
              _id: opponentEntry.id,
              name: opponentEntry.name,
              rating: opponentEntry.rating,
            }
          : null,
        result,
        endReason: m.endReason,
        bestTestsPassed: me?.bestTestsPassed ?? 0,
        totalTests: me?.totalTests ?? 0,
        ratingBefore: me?.ratingBefore ?? null,
        ratingAfter: me?.ratingAfter ?? null,
        ratingDelta: me?.ratingDelta ?? 0,
        startTime: m.startTime,
        endTime: m.endTime,
      };
    });

    return res.status(200).json({
      matches: formatted,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    return next(err);
  }
}

function computeStreaks(dates: string[], now = new Date()) {
  const dateSet = new Set(dates);
  if (dateSet.size === 0) {
    return { current: 0, longest: 0, activeToday: false };
  }

  const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const todayStr = todayUtc.toISOString().slice(0, 10);
  const activeToday = dateSet.has(todayStr);

  const cursor = new Date(todayUtc);
  if (!activeToday) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  let current = 0;
  while (dateSet.has(cursor.toISOString().slice(0, 10))) {
    current += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  const sorted = Array.from(dateSet).sort();
  let longest = 0;
  let run = 0;
  let prevMs: number | null = null;
  const ONE_DAY_MS = 24 * 60 * 60 * 1000;

  for (const d of sorted) {
    const ms = Date.parse(`${d}T00:00:00Z`);
    if (prevMs !== null && ms - prevMs === ONE_DAY_MS) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longest) longest = run;
    prevMs = ms;
  }

  return { current, longest, activeToday };
}

export async function getUserStats(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const userId = String(req.params.id);
    if (!isValidUuid(userId)) {
      throw new AppError('Invalid user ID', 400);
    }

    const db = getDb();
    const [user] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.id, userId))
      .limit(1);

    if (!user) {
      throw new AppError('User not found', 404);
    }

    const solvedRows = await db
      .select({ problemId: schema.userSolvedProblems.problemId })
      .from(schema.userSolvedProblems)
      .where(eq(schema.userSolvedProblems.userId, userId));

    const now = new Date();
    const sinceDate = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 371)
    );

    const [subRows, matchRows] = await Promise.all([
      db
        .select({
          submission: schema.submissions,
          problem: {
            id: schema.problems.id,
            difficulty: schema.problems.difficulty,
            tags: schema.problems.tags,
          },
        })
        .from(schema.submissions)
        .innerJoin(schema.problems, eq(schema.submissions.problemId, schema.problems.id))
        .where(and(eq(schema.submissions.userId, userId), eq(schema.submissions.mode, 'submit'))),
      db
        .select({
          match: schema.matches,
          problemDifficulty: schema.problems.difficulty,
        })
        .from(schema.matchPlayers)
        .innerJoin(schema.matches, eq(schema.matchPlayers.matchId, schema.matches.id))
        .leftJoin(schema.problems, eq(schema.matches.problemId, schema.problems.id))
        .where(and(eq(schema.matchPlayers.userId, userId), eq(schema.matches.status, 'completed'))),
    ]);

    const diffStats = new Map<
      string,
      { attempts: number; acceptedSubmissions: number; solvedIds: Set<string> }
    >();
    const tagStats = new Map<
      string,
      { attempts: number; acceptedSubmissions: number; solvedIds: Set<string> }
    >();
    const activityMap = new Map<
      string,
      { date: string; duels: number; submissions: number; accepted: number }
    >();

    for (const { submission: s, problem: p } of subRows) {
      const dEntry = diffStats.get(p.difficulty) || {
        attempts: 0,
        acceptedSubmissions: 0,
        solvedIds: new Set<string>(),
      };
      dEntry.attempts += 1;
      if (s.verdict === 'Accepted') {
        dEntry.acceptedSubmissions += 1;
        dEntry.solvedIds.add(p.id);
      }
      diffStats.set(p.difficulty, dEntry);

      for (const tag of p.tags) {
        const tEntry = tagStats.get(tag) || {
          attempts: 0,
          acceptedSubmissions: 0,
          solvedIds: new Set<string>(),
        };
        tEntry.attempts += 1;
        if (s.verdict === 'Accepted') {
          tEntry.acceptedSubmissions += 1;
          tEntry.solvedIds.add(p.id);
        }
        tagStats.set(tag, tEntry);
      }

      if (s.createdAt >= sinceDate) {
        const dateStr = s.createdAt.toISOString().slice(0, 10);
        const act = activityMap.get(dateStr) || {
          date: dateStr,
          duels: 0,
          submissions: 0,
          accepted: 0,
        };
        act.submissions += 1;
        if (s.verdict === 'Accepted') act.accepted += 1;
        activityMap.set(dateStr, act);
      }
    }

    const matchByDiff = new Map<string, { played: number; won: number }>();
    const wonMatchIds = new Set<string>();

    for (const { match: m, problemDifficulty } of matchRows) {
      if (problemDifficulty) {
        const mStat = matchByDiff.get(problemDifficulty) || { played: 0, won: 0 };
        mStat.played += 1;
        if (m.winnerId === userId) mStat.won += 1;
        matchByDiff.set(problemDifficulty, mStat);
      }
      if (m.winnerId === userId) {
        wonMatchIds.add(m.id);
      }
      const actDate = m.endTime || m.createdAt;
      if (actDate >= sinceDate) {
        const dateStr = actDate.toISOString().slice(0, 10);
        const act = activityMap.get(dateStr) || {
          date: dateStr,
          duels: 0,
          submissions: 0,
          accepted: 0,
        };
        act.duels += 1;
        activityMap.set(dateStr, act);
      }
    }

    let hasZeroBugWin = false;
    if (wonMatchIds.size > 0) {
      const wonSubsByMatch = new Map<string, { total: number; accepted: number }>();
      for (const { submission: s } of subRows) {
        if (s.matchId && wonMatchIds.has(s.matchId)) {
          const entry = wonSubsByMatch.get(s.matchId) || { total: 0, accepted: 0 };
          entry.total += 1;
          if (s.verdict === 'Accepted') entry.accepted += 1;
          wonSubsByMatch.set(s.matchId, entry);
        }
      }
      hasZeroBugWin = Array.from(wonSubsByMatch.values()).some(
        (v) => v.total > 0 && v.total === v.accepted
      );
    }

    const activity = Array.from(activityMap.values())
      .map((entry) => ({
        ...entry,
        count: entry.duels + entry.submissions,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const byDifficulty = (['Easy', 'Medium', 'Hard'] as const).map((diff) => {
      const subRow = diffStats.get(diff);
      const mRow = matchByDiff.get(diff);
      const played = mRow?.played || 0;
      const won = mRow?.won || 0;
      return {
        difficulty: diff,
        solved: subRow?.solvedIds.size || 0,
        attempts: subRow?.attempts || 0,
        matchesPlayed: played,
        winRate: played > 0 ? Math.round((won / played) * 100) : 0,
      };
    });

    const byTag = Array.from(tagStats.entries())
      .sort((a, b) => b[1].attempts - a[1].attempts || a[0].localeCompare(b[0]))
      .map(([tag, t]) => ({
        tag,
        solved: t.solvedIds.size,
        attempts: t.attempts,
        acceptRate: t.attempts > 0 ? Math.round((t.acceptedSubmissions / t.attempts) * 100) : 0,
      }));

    const totalMatches = (user.wins || 0) + (user.losses || 0) + (user.draws || 0);
    const winRate = totalMatches > 0 ? Math.round(((user.wins || 0) / totalMatches) * 100) : 0;
    const hasTagSolved = (pattern: RegExp) => byTag.some((t) => t.solved > 0 && pattern.test(t.tag));
    const streaks = computeStreaks(
      activity.map((a) => a.date),
      now
    );

    const badges = [
      {
        id: 'first-blood',
        name: 'First Blood',
        description: 'Win your first duel',
        unlocked: (user.wins || 0) >= 1,
      },
      {
        id: 'ten-duels',
        name: '10 Duels',
        description: 'Complete 10 duels',
        unlocked: totalMatches >= 10,
      },
      {
        id: 'elo-climber',
        name: 'Elo Climber',
        description: 'Climb above 1200 Elo',
        unlocked: (user.rating || 1200) > 1200,
      },
      {
        id: 'graph-theorist',
        name: 'Graph Theorist',
        description: 'Solve a Graph problem',
        unlocked: hasTagSolved(/graph/i),
      },
      {
        id: 'dp-specialist',
        name: 'DP Specialist',
        description: 'Solve a Dynamic Programming problem',
        unlocked: hasTagSolved(/\bdp\b|dynamic\s*programming/i),
      },
      {
        id: 'zero-bug-duel',
        name: 'Zero-Bug Duel',
        description: 'Win a duel with 100% accepted submissions',
        unlocked: hasZeroBugWin,
      },
    ];

    return res.status(200).json({
      user: {
        id: user.id,
        _id: user.id,
        name: user.name,
        rating: user.rating,
        wins: user.wins,
        losses: user.losses,
        draws: user.draws,
        matchesPlayed: totalMatches,
        winRate,
        solvedCount: solvedRows.length,
        createdAt: user.createdAt,
      },
      byDifficulty,
      byTag,
      activity,
      streaks,
      badges,
    });
  } catch (err) {
    return next(err);
  }
}
