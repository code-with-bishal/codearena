import axios from 'axios';
import type { NextFunction, Request, Response } from 'express';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb, schema } from '../db/index.js';
import { isValidUuid } from '../db/helpers.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  buildMatchStatePayload,
  completeMatch,
  getDurationForDifficulty,
  getSocketServer,
} from '../services/matchManager.js';
import { generateUniqueRoomCode } from '../services/matchmakingService.js';
import type { RequestedDifficulty } from '../../../shared/types.js';

export const createRoomSchema = z.object({
  difficulty: z.enum(['Any', 'Easy', 'Medium', 'Hard']).optional().default('Any'),
  problemId: z.string().trim().optional(),
  externalProblemId: z.string().trim().optional(),
  durationSec: z
    .union([
      z.literal('auto'),
      z
        .number()
        .int()
        .refine((val) => [600, 900, 1200, 1500, 1800].includes(val), {
          message: 'Duration must be auto, 600, 900, 1200, 1500, or 1800 seconds',
        }),
    ])
    .optional()
    .default('auto'),
});

export const cfHandleSchema = z.object({
  handle: z
    .string()
    .trim()
    .min(1, 'Codeforces handle is required')
    .max(40, 'Codeforces handle is too long')
    .regex(/^[A-Za-z0-9_.-]+$/, 'Invalid Codeforces handle format'),
});

export const verifyCfSchema = z.object({
  handle: z.string().trim().optional(),
});

export async function createRoom(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const { difficulty, durationSec, problemId, externalProblemId } = req.body as z.infer<
      typeof createRoomSchema
    >;
    const db = getDb();
    let resolvedProblemId: string | null = null;
    let resolvedExternalProblemId: string | null = null;
    let resolvedDifficulty: RequestedDifficulty = difficulty;

    if (externalProblemId) {
      if (!isValidUuid(externalProblemId)) {
        throw new AppError('Invalid Codeforces problem ID', 400);
      }
      const [extProblem] = await db
        .select()
        .from(schema.externalProblems)
        .where(
          and(
            eq(schema.externalProblems.id, externalProblemId),
            eq(schema.externalProblems.platform, 'Codeforces')
          )
        )
        .limit(1);

      if (!extProblem) {
        throw new AppError('Selected Codeforces problem not found', 404);
      }
      resolvedExternalProblemId = extProblem.id;
      resolvedDifficulty = extProblem.difficulty;
    } else if (problemId) {
      if (!isValidUuid(problemId)) {
        throw new AppError('Invalid problem ID', 400);
      }
      const [selectedProblem] = await db
        .select()
        .from(schema.problems)
        .where(and(eq(schema.problems.id, problemId), eq(schema.problems.isActive, true)))
        .limit(1);

      if (!selectedProblem) {
        throw new AppError('Selected problem not found', 404);
      }
      resolvedProblemId = selectedProblem.id;
      resolvedDifficulty = selectedProblem.difficulty;
    }

    const isAutoDuration =
      durationSec === 'auto' || durationSec === undefined || durationSec === null;
    const resolvedDurationSec = isAutoDuration
      ? getDurationForDifficulty(resolvedDifficulty)
      : durationSec;

    const roomCode = await generateUniqueRoomCode();
    const user = req.user!;

    const match = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(schema.matches)
        .values({
          roomCode,
          mode: 'private',
          requestedDifficulty: resolvedDifficulty,
          problemId: resolvedProblemId,
          externalProblemId: resolvedExternalProblemId,
          durationSec: resolvedDurationSec,
          autoDuration: isAutoDuration,
          status: 'waiting',
        })
        .returning();

      await tx.insert(schema.matchPlayers).values({
        matchId: inserted.id,
        userId: user.id,
        slot: 0,
        ready: false,
        connected: true,
        codeforcesHandle: user.codeforcesHandle || '',
        ratingBefore: user.rating,
      });

      return inserted;
    });

    const payload = await buildMatchStatePayload(match.id);
    return res.status(201).json(payload);
  } catch (err) {
    return next(err);
  }
}

export async function joinRoom(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const code = String(req.params.code || '').trim().toUpperCase();
    const db = getDb();
    const [match] = await db
      .select()
      .from(schema.matches)
      .where(eq(schema.matches.roomCode, code))
      .limit(1);

    if (!match) {
      throw new AppError('Room not found', 404);
    }

    const players = await db
      .select()
      .from(schema.matchPlayers)
      .where(eq(schema.matchPlayers.matchId, match.id));

    const user = req.user!;
    const alreadyInRoom = players.some((p) => p.userId === user.id);

    if (alreadyInRoom) {
      const payload = await buildMatchStatePayload(match.id);
      return res.status(200).json(payload);
    }

    if (match.status !== 'waiting') {
      throw new AppError('This match has already started or completed', 400);
    }

    if (players.length >= 2) {
      throw new AppError('Room is already full', 400);
    }

    await db.insert(schema.matchPlayers).values({
      matchId: match.id,
      userId: user.id,
      slot: players.length,
      ready: false,
      connected: true,
      codeforcesHandle: user.codeforcesHandle || '',
      ratingBefore: user.rating,
    });

    const payload = await buildMatchStatePayload(match.id);
    const io = getSocketServer();
    if (io && payload) {
      io.to(code).emit('room:state', payload);
    }

    return res.status(200).json(payload);
  } catch (err) {
    return next(err);
  }
}

export async function getRoomState(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const code = String(req.params.code || '').trim().toUpperCase();
    const db = getDb();
    const [matchDoc] = await db
      .select()
      .from(schema.matches)
      .where(eq(schema.matches.roomCode, code))
      .limit(1);

    if (!matchDoc) {
      throw new AppError('Room not found', 404);
    }

    const players = await db
      .select()
      .from(schema.matchPlayers)
      .where(eq(schema.matchPlayers.matchId, matchDoc.id));

    const isParticipant = players.some((p) => p.userId === req.user!.id);
    if (!isParticipant) {
      throw new AppError('You are not a participant in this room', 403);
    }

    const payload = await buildMatchStatePayload(matchDoc.id);
    return res.status(200).json(payload);
  } catch (err) {
    return next(err);
  }
}

function parseCodeforcesTarget(extProblem: { url?: string; code?: string } | null) {
  const urlMatch = /\/problem\/(\d+)\/([^/?#]+)/i.exec(extProblem?.url || '');
  if (urlMatch) {
    return {
      contestId: Number.parseInt(urlMatch[1], 10),
      index: urlMatch[2].toUpperCase(),
    };
  }
  const codeMatch = /^(\d+)([A-Za-z]\d*)$/.exec(extProblem?.code || '');
  if (codeMatch) {
    return {
      contestId: Number.parseInt(codeMatch[1], 10),
      index: codeMatch[2].toUpperCase(),
    };
  }
  return null;
}

export async function saveCfHandle(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const code = String(req.params.code || '').trim().toUpperCase();
    const { handle } = req.body as z.infer<typeof cfHandleSchema>;
    const db = getDb();

    const [match] = await db
      .select()
      .from(schema.matches)
      .where(eq(schema.matches.roomCode, code))
      .limit(1);

    if (!match) {
      throw new AppError('Room not found', 404);
    }

    const [player] = await db
      .select()
      .from(schema.matchPlayers)
      .where(
        and(eq(schema.matchPlayers.matchId, match.id), eq(schema.matchPlayers.userId, req.user!.id))
      )
      .limit(1);

    if (!player) {
      throw new AppError('You are not a participant in this room', 403);
    }

    await Promise.all([
      db
        .update(schema.matchPlayers)
        .set({ codeforcesHandle: handle })
        .where(eq(schema.matchPlayers.id, player.id)),
      db
        .update(schema.users)
        .set({ codeforcesHandle: handle, updatedAt: new Date() })
        .where(eq(schema.users.id, req.user!.id)),
    ]);

    const payload = await buildMatchStatePayload(match.id);
    const io = getSocketServer();
    if (io && payload) {
      io.to(code).emit('room:state', payload);
    }

    return res.status(200).json(payload);
  } catch (err) {
    return next(err);
  }
}

export async function verifyCfSubmission(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const code = String(req.params.code || '').trim().toUpperCase();
    const db = getDb();

    const [match] = await db
      .select()
      .from(schema.matches)
      .where(eq(schema.matches.roomCode, code))
      .limit(1);

    if (!match) {
      throw new AppError('Room not found', 404);
    }
    if (!match.externalProblemId) {
      throw new AppError('This room is not an external Codeforces duel', 400);
    }
    if (match.status !== 'active') {
      throw new AppError('Duel is not active', 400);
    }

    const [extProblem] = await db
      .select()
      .from(schema.externalProblems)
      .where(eq(schema.externalProblems.id, match.externalProblemId))
      .limit(1);

    const [player] = await db
      .select()
      .from(schema.matchPlayers)
      .where(
        and(eq(schema.matchPlayers.matchId, match.id), eq(schema.matchPlayers.userId, req.user!.id))
      )
      .limit(1);

    if (!player) {
      throw new AppError('You are not a participant in this room', 403);
    }

    const bodyHandle = (req.body as z.infer<typeof verifyCfSchema> | undefined)?.handle;
    const handle = (bodyHandle || player.codeforcesHandle || req.user!.codeforcesHandle || '').trim();
    if (!handle) {
      throw new AppError('Please enter your Codeforces handle first', 400);
    }

    if (player.codeforcesHandle !== handle) {
      await Promise.all([
        db
          .update(schema.matchPlayers)
          .set({ codeforcesHandle: handle })
          .where(eq(schema.matchPlayers.id, player.id)),
        db
          .update(schema.users)
          .set({ codeforcesHandle: handle, updatedAt: new Date() })
          .where(eq(schema.users.id, req.user!.id)),
      ]);
    }

    const target = parseCodeforcesTarget(extProblem || null);
    if (!target) {
      throw new AppError('Invalid Codeforces problem reference', 400);
    }

    const { data } = await axios.get<{
      status?: string;
      result?: Array<{
        verdict?: string;
        creationTimeSeconds?: number;
        problem?: { contestId?: number; index?: string };
      }>;
    }>('https://codeforces.com/api/user.status', {
      params: { handle, from: 1, count: 20 },
      timeout: 10000,
    });

    if (data?.status !== 'OK' || !Array.isArray(data?.result)) {
      throw new AppError('Could not fetch submissions from Codeforces', 502);
    }

    const minTimestampMs = (match.startTime ? new Date(match.startTime).getTime() : 0) - 5000;
    const matchingSubs = data.result.filter(
      (sub) =>
        sub?.problem?.contestId === target.contestId &&
        String(sub?.problem?.index || '').toUpperCase() === target.index &&
        Number(sub?.creationTimeSeconds || 0) * 1000 >= minTimestampMs
    );

    const accepted = matchingSubs.find((sub) => sub.verdict === 'OK');
    if (accepted) {
      await db
        .update(schema.matchPlayers)
        .set({ bestTestsPassed: 1, lastVerdict: 'Accepted (CF)' })
        .where(eq(schema.matchPlayers.id, player.id));

      await completeMatch(match.id, {
        endReason: 'all_tests_passed',
        winnerId: req.user!.id,
      });

      return res.status(200).json({
        verified: true,
        verdict: 'OK',
        message: 'Accepted on Codeforces! You won the duel.',
      });
    }

    const latest = matchingSubs[0];
    if (latest?.verdict) {
      await db
        .update(schema.matchPlayers)
        .set({ lastVerdict: latest.verdict })
        .where(eq(schema.matchPlayers.id, player.id));
    }

    return res.status(200).json({
      verified: false,
      verdict: latest?.verdict || null,
      message: latest?.verdict
        ? `Latest Codeforces verdict: ${latest.verdict}. Keep trying!`
        : 'No submission found on Codeforces for this problem since the duel started.',
    });
  } catch (err) {
    if (err instanceof AppError) return next(err);
    const axiosErr = err as { response?: { data?: { comment?: string } } };
    if (axiosErr.response?.data?.comment) {
      return next(new AppError(`Codeforces API: ${axiosErr.response.data.comment}`, 400));
    }
    return next(err);
  }
}
