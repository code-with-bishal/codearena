import { and, desc, eq, inArray } from 'drizzle-orm';
import type { Server } from 'socket.io';
import { getDb, schema } from '../db/index.js';
import { getRedis } from '../config/redis.js';
import { calculateEloRatings } from './eloService.js';
import type {
  ClientToServerEvents,
  Difficulty,
  ExternalProblemPublic,
  MatchPayload,
  MatchPlayerPayload,
  MatchStatePayload,
  PlayerSubmissionSnapshot,
  ProblemPublic,
  RequestedDifficulty,
  ServerToClientEvents,
} from '../../../shared/types.js';

type TypedIO = Server<ClientToServerEvents, ServerToClientEvents>;

const activeMatchTimers = new Map<string, NodeJS.Timeout>();
const disconnectTimers = new Map<string, NodeJS.Timeout>();
let ioInstance: TypedIO | null = null;

export function setSocketServer(io: TypedIO): void {
  ioInstance = io;
}

export function getSocketServer(): TypedIO | null {
  return ioInstance;
}

function disconnectKey(matchId: string, userId: string): string {
  return `${matchId}:${userId}`;
}

export function clearMatchTimers(matchId: string): void {
  const timer = activeMatchTimers.get(matchId);
  if (timer) {
    clearTimeout(timer);
    activeMatchTimers.delete(matchId);
  }

  for (const [dKey, dTimer] of disconnectTimers.entries()) {
    if (dKey.startsWith(`${matchId}:`)) {
      clearTimeout(dTimer);
      disconnectTimers.delete(dKey);
    }
  }

  getRedis().del(`match:timer:${matchId}`).catch(() => {});
}

export function getDurationForDifficulty(difficulty: Difficulty | RequestedDifficulty): number {
  switch (difficulty) {
    case 'Easy':
      return 600;
    case 'Medium':
      return 900;
    case 'Hard':
      return 1500;
    default:
      return 900;
  }
}

export function clearAllTimers(): void {
  for (const timer of activeMatchTimers.values()) {
    clearTimeout(timer);
  }
  activeMatchTimers.clear();

  for (const timer of disconnectTimers.values()) {
    clearTimeout(timer);
  }
  disconnectTimers.clear();
}

export type DbProblemRow = typeof schema.problems.$inferSelect;
export type DbExternalProblemRow = typeof schema.externalProblems.$inferSelect;

export function sanitizeProblemForClient(
  problemDoc: DbProblemRow | null | undefined
): ProblemPublic | null {
  if (!problemDoc) return null;
  const { hiddenTests: _hidden, ...rest } = problemDoc;
  return {
    ...rest,
    _id: rest.id,
  };
}

export function formatExternalProblem(
  ext: DbExternalProblemRow | null | undefined
): ExternalProblemPublic | null {
  if (!ext) return null;
  return {
    ...ext,
    _id: ext.id,
  };
}

export async function pickProblemForMatch(matchId: string): Promise<DbProblemRow> {
  const db = getDb();
  const [match] = await db
    .select()
    .from(schema.matches)
    .where(eq(schema.matches.id, matchId))
    .limit(1);

  if (!match) {
    throw new Error('Match not found');
  }

  if (match.problemId) {
    const [preselected] = await db
      .select()
      .from(schema.problems)
      .where(and(eq(schema.problems.id, match.problemId), eq(schema.problems.isActive, true)))
      .limit(1);
    if (preselected) {
      return preselected;
    }
  }

  const players = await db
    .select({ userId: schema.matchPlayers.userId })
    .from(schema.matchPlayers)
    .where(eq(schema.matchPlayers.matchId, matchId));

  const playerIds = players.map((p) => p.userId);
  const solvedRows =
    playerIds.length > 0
      ? await db
          .select({ problemId: schema.userSolvedProblems.problemId })
          .from(schema.userSolvedProblems)
          .where(inArray(schema.userSolvedProblems.userId, playerIds))
      : [];

  const solvedSet = new Set(solvedRows.map((r) => r.problemId));

  let candidates =
    match.requestedDifficulty && match.requestedDifficulty !== 'Any'
      ? await db
          .select()
          .from(schema.problems)
          .where(
            and(
              eq(schema.problems.isActive, true),
              eq(schema.problems.difficulty, match.requestedDifficulty as Difficulty)
            )
          )
      : await db.select().from(schema.problems).where(eq(schema.problems.isActive, true));

  if (candidates.length === 0) {
    candidates = await db
      .select()
      .from(schema.problems)
      .where(eq(schema.problems.isActive, true));
  }
  if (candidates.length === 0) {
    throw new Error('No active problems available in database');
  }

  const unsolved = candidates.filter((p) => !solvedSet.has(p.id));
  const pool = unsolved.length > 0 ? unsolved : candidates;
  return pool[Math.floor(Math.random() * pool.length)];
}

export async function buildMatchStatePayload(matchId: string): Promise<MatchStatePayload | null> {
  const db = getDb();
  const [matchRow] = await db
    .select()
    .from(schema.matches)
    .where(eq(schema.matches.id, matchId))
    .limit(1);

  if (!matchRow) return null;

  const playerRows = await db
    .select({
      player: schema.matchPlayers,
      user: {
        id: schema.users.id,
        name: schema.users.name,
        rating: schema.users.rating,
        wins: schema.users.wins,
        losses: schema.users.losses,
        draws: schema.users.draws,
        codeforcesHandle: schema.users.codeforcesHandle,
      },
    })
    .from(schema.matchPlayers)
    .innerJoin(schema.users, eq(schema.matchPlayers.userId, schema.users.id))
    .where(eq(schema.matchPlayers.matchId, matchId))
    .orderBy(schema.matchPlayers.slot);

  const [problemRow] = matchRow.problemId
    ? await db
        .select()
        .from(schema.problems)
        .where(eq(schema.problems.id, matchRow.problemId))
        .limit(1)
    : [null];

  const [extRow] = matchRow.externalProblemId
    ? await db
        .select()
        .from(schema.externalProblems)
        .where(eq(schema.externalProblems.id, matchRow.externalProblemId))
        .limit(1)
    : [null];

  const formattedPlayers: MatchPlayerPayload[] = playerRows.map(({ player, user }) => ({
    userId: {
      id: user.id,
      _id: user.id,
      name: user.name,
      rating: user.rating,
      wins: user.wins,
      losses: user.losses,
      draws: user.draws,
      codeforcesHandle: user.codeforcesHandle,
    },
    ready: player.ready,
    connected: player.connected,
    bestTestsPassed: player.bestTestsPassed,
    totalTests: player.totalTests,
    lastVerdict: player.lastVerdict,
    codeforcesHandle: player.codeforcesHandle,
    tabSwitches: player.tabSwitches,
    ratingBefore: player.ratingBefore,
    ratingAfter: player.ratingAfter,
    ratingDelta: player.ratingDelta,
  }));

  const matchPayload: MatchPayload = {
    id: matchRow.id,
    _id: matchRow.id,
    roomCode: matchRow.roomCode,
    mode: matchRow.mode,
    requestedDifficulty: matchRow.requestedDifficulty,
    players: formattedPlayers,
    problemId: sanitizeProblemForClient(problemRow),
    externalProblemId: formatExternalProblem(extRow),
    status: matchRow.status,
    durationSec: matchRow.durationSec,
    autoDuration: matchRow.autoDuration,
    startTime: matchRow.startTime,
    endTime: matchRow.endTime,
    winnerId: matchRow.winnerId,
    isDraw: matchRow.isDraw,
    endReason: matchRow.endReason,
    createdAt: matchRow.createdAt,
    updatedAt: matchRow.updatedAt,
  };

  let submissionsByPlayer: Record<string, PlayerSubmissionSnapshot | null> | null = null;
  if (matchRow.status === 'completed') {
    const subs = await db
      .select()
      .from(schema.submissions)
      .where(eq(schema.submissions.matchId, matchRow.id))
      .orderBy(desc(schema.submissions.createdAt));

    submissionsByPlayer = {};
    for (const { user } of playerRows) {
      const uid = user.id;
      const playerSubmit = subs.find((s) => s.userId === uid && s.mode === 'submit');
      const fallbackAny = subs.find((s) => s.userId === uid);
      const chosen = playerSubmit || fallbackAny || null;
      submissionsByPlayer[uid] = chosen
        ? {
            code: chosen.code,
            language: chosen.language,
            verdict: chosen.verdict,
            testsPassed: chosen.testsPassed,
            totalTests: chosen.totalTests,
            runtimeMs: chosen.runtimeMs,
          }
        : null;
    }
  }

  return {
    match: matchPayload,
    submissionsByPlayer,
    serverNow: Date.now(),
  };
}

export async function startMatch(matchId: string) {
  const db = getDb();
  const [existing] = await db
    .select()
    .from(schema.matches)
    .where(eq(schema.matches.id, matchId))
    .limit(1);

  if (!existing || existing.status !== 'waiting') {
    return null;
  }

  const players = await db
    .select()
    .from(schema.matchPlayers)
    .where(eq(schema.matchPlayers.matchId, matchId));

  if (players.length < 2) {
    return null;
  }

  const isExternalCf = Boolean(existing.externalProblemId);
  const problem = isExternalCf ? null : await pickProblemForMatch(matchId);
  const [externalProblem] =
    isExternalCf && existing.externalProblemId
      ? await db
          .select()
          .from(schema.externalProblems)
          .where(eq(schema.externalProblems.id, existing.externalProblemId))
          .limit(1)
      : [null];

  const totalHiddenTests = isExternalCf ? 1 : problem?.hiddenTests?.length || 0;
  const actualDifficulty =
    problem?.difficulty || externalProblem?.difficulty || existing.requestedDifficulty;
  const effectiveDurationSec =
    existing.autoDuration !== false
      ? getDurationForDifficulty(actualDifficulty)
      : existing.durationSec || 900;
  const startTime = new Date();
  const endTime = new Date(startTime.getTime() + effectiveDurationSec * 1000);

  const [updated] = await db
    .update(schema.matches)
    .set({
      status: 'active',
      problemId: problem ? problem.id : null,
      durationSec: effectiveDurationSec,
      startTime,
      endTime,
      updatedAt: new Date(),
    })
    .where(and(eq(schema.matches.id, matchId), eq(schema.matches.status, 'waiting')))
    .returning();

  if (!updated) {
    return null;
  }

  await db
    .update(schema.matchPlayers)
    .set({
      totalTests: totalHiddenTests,
      lastVerdict: isExternalCf ? 'Solving on CF' : 'Coding',
    })
    .where(eq(schema.matchPlayers.matchId, matchId));

  await getRedis()
    .set(`match:timer:${matchId}`, endTime.toISOString(), effectiveDurationSec + 60)
    .catch(() => {});

  const timerMs = Math.max(1000, effectiveDurationSec * 1000);
  const timeoutHandle = setTimeout(() => {
    completeMatch(matchId, { endReason: 'timeout' }).catch((err) => {
      console.error('Match timeout error:', err);
    });
  }, timerMs);
  activeMatchTimers.set(matchId, timeoutHandle);

  const fullState = await buildMatchStatePayload(matchId);
  if (!fullState) return null;

  const payload = {
    roomCode: updated.roomCode,
    match: fullState.match,
    problem: sanitizeProblemForClient(problem),
    externalProblem: formatExternalProblem(externalProblem),
    startTime: startTime.toISOString(),
    endTime: endTime.toISOString(),
    serverNow: Date.now(),
  };

  if (ioInstance) {
    (ioInstance.to(updated.roomCode) as unknown as { emit: (ev: string, data: unknown) => void }).emit(
      'match:start',
      payload
    );
  }

  return payload;
}

export async function completeMatch(
  matchId: string,
  {
    endReason,
    winnerId = null,
    isDraw = false,
  }: { endReason: string; winnerId?: string | null; isDraw?: boolean }
): Promise<MatchStatePayload | null> {
  const db = getDb();

  const completed = await db.transaction(async (tx) => {
    const [snapshot] = await tx
      .select()
      .from(schema.matches)
      .where(eq(schema.matches.id, matchId))
      .limit(1);

    if (!snapshot || snapshot.status !== 'active') {
      return null;
    }

    const players = await tx
      .select()
      .from(schema.matchPlayers)
      .where(eq(schema.matchPlayers.matchId, matchId))
      .orderBy(schema.matchPlayers.slot);

    let resolvedWinnerId = winnerId;
    let resolvedIsDraw = isDraw;

    if (endReason === 'timeout' && players.length === 2) {
      const [p1, p2] = players;
      if (p1.bestTestsPassed > p2.bestTestsPassed) {
        resolvedWinnerId = p1.userId;
        resolvedIsDraw = false;
      } else if (p2.bestTestsPassed > p1.bestTestsPassed) {
        resolvedWinnerId = p2.userId;
        resolvedIsDraw = false;
      } else {
        resolvedWinnerId = null;
        resolvedIsDraw = true;
      }
    }

    const [updatedMatch] = await tx
      .update(schema.matches)
      .set({
        status: 'completed',
        endReason,
        endTime: new Date(),
        winnerId: resolvedIsDraw ? null : resolvedWinnerId,
        isDraw: resolvedIsDraw,
        updatedAt: new Date(),
      })
      .where(and(eq(schema.matches.id, matchId), eq(schema.matches.status, 'active')))
      .returning();

    if (!updatedMatch) {
      return null;
    }

    if (players.length === 2) {
      const [pA, pB] = players;
      const [userA] = await tx
        .select()
        .from(schema.users)
        .where(eq(schema.users.id, pA.userId))
        .limit(1);
      const [userB] = await tx
        .select()
        .from(schema.users)
        .where(eq(schema.users.id, pB.userId))
        .limit(1);

      if (userA && userB) {
        const outcomeA = resolvedIsDraw ? 0.5 : resolvedWinnerId === userA.id ? 1 : 0;
        const applyElo = updatedMatch.mode === 'ranked';
        const elo = applyElo
          ? calculateEloRatings(userA.rating, userB.rating, outcomeA)
          : {
              playerA: { before: userA.rating, after: userA.rating, delta: 0 },
              playerB: { before: userB.rating, after: userB.rating, delta: 0 },
            };

        await tx
          .update(schema.matchPlayers)
          .set({
            ratingBefore: elo.playerA.before,
            ratingAfter: elo.playerA.after,
            ratingDelta: elo.playerA.delta,
          })
          .where(eq(schema.matchPlayers.id, pA.id));

        await tx
          .update(schema.matchPlayers)
          .set({
            ratingBefore: elo.playerB.before,
            ratingAfter: elo.playerB.after,
            ratingDelta: elo.playerB.delta,
          })
          .where(eq(schema.matchPlayers.id, pB.id));

        await tx
          .update(schema.users)
          .set({
            rating: applyElo ? elo.playerA.after : userA.rating,
            draws: resolvedIsDraw ? userA.draws + 1 : userA.draws,
            wins: !resolvedIsDraw && outcomeA === 1 ? userA.wins + 1 : userA.wins,
            losses: !resolvedIsDraw && outcomeA === 0 ? userA.losses + 1 : userA.losses,
            updatedAt: new Date(),
          })
          .where(eq(schema.users.id, userA.id));

        await tx
          .update(schema.users)
          .set({
            rating: applyElo ? elo.playerB.after : userB.rating,
            draws: resolvedIsDraw ? userB.draws + 1 : userB.draws,
            wins: !resolvedIsDraw && outcomeA === 0 ? userB.wins + 1 : userB.wins,
            losses: !resolvedIsDraw && outcomeA === 1 ? userB.losses + 1 : userB.losses,
            updatedAt: new Date(),
          })
          .where(eq(schema.users.id, userB.id));

        if (endReason === 'all_tests_passed' && updatedMatch.problemId && !resolvedIsDraw) {
          const winnerUserId = outcomeA === 1 ? userA.id : userB.id;
          await tx
            .insert(schema.userSolvedProblems)
            .values({
              userId: winnerUserId,
              problemId: updatedMatch.problemId,
            })
            .onConflictDoNothing();
        }
      }
    }

    return updatedMatch;
  });

  if (!completed) {
    return null;
  }

  clearMatchTimers(matchId);
  await getRedis().flushPrefix('leaderboard:').catch(() => {});

  const fullState = await buildMatchStatePayload(completed.id);
  if (ioInstance && fullState) {
    (ioInstance.to(completed.roomCode) as unknown as { emit: (ev: string, data: unknown) => void }).emit(
      'match:end',
      {
        roomCode: completed.roomCode,
        match: fullState.match,
        submissionsByPlayer: fullState.submissionsByPlayer,
        serverNow: fullState.serverNow,
      }
    );
  }

  return fullState;
}

export function scheduleDisconnectForfeit(
  matchId: string,
  userId: string,
  graceMs = 60000
): void {
  const key = disconnectKey(matchId, userId);
  const existingTimer = disconnectTimers.get(key);
  if (existingTimer) {
    clearTimeout(existingTimer);
  }

  const handle = setTimeout(async () => {
    disconnectTimers.delete(key);
    try {
      const db = getDb();
      const [match] = await db
        .select()
        .from(schema.matches)
        .where(eq(schema.matches.id, matchId))
        .limit(1);
      if (!match || match.status !== 'active') return;

      const players = await db
        .select()
        .from(schema.matchPlayers)
        .where(eq(schema.matchPlayers.matchId, matchId));

      const disconnectedPlayer = players.find((p) => p.userId === userId);
      if (!disconnectedPlayer || disconnectedPlayer.connected) return;

      const opponent = players.find((p) => p.userId !== userId);
      if (!opponent) return;

      await completeMatch(matchId, {
        endReason: 'forfeit',
        winnerId: opponent.userId,
        isDraw: false,
      });
    } catch (err) {
      console.error('Disconnect forfeit error:', err);
    }
  }, graceMs);

  disconnectTimers.set(key, handle);
}

export function cancelDisconnectForfeit(matchId: string, userId: string): void {
  const key = disconnectKey(matchId, userId);
  const existing = disconnectTimers.get(key);
  if (existing) {
    clearTimeout(existing);
    disconnectTimers.delete(key);
  }
}
