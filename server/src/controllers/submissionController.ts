import type { NextFunction, Request, Response } from 'express';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb, schema } from '../db/index.js';
import { isValidUuid } from '../db/helpers.js';
import { executeBatch } from '../services/judge0Service.js';
import { AppError } from '../middleware/errorHandler.js';

export const submissionSchema = z.object({
  matchId: z.string().min(1, 'matchId is required'),
  language: z.enum(['cpp', 'java', 'python', 'javascript']),
  code: z.string().min(1, 'Source code cannot be empty').max(100000, 'Code exceeds size limit'),
});

export const practiceSubmissionSchema = z.object({
  problemId: z.string().min(1, 'problemId is required'),
  language: z.enum(['cpp', 'java', 'python', 'javascript']),
  code: z.string().min(1, 'Source code cannot be empty').max(100000, 'Code exceeds size limit'),
});

interface SubmissionMatchHooks {
  onSubmissionUpdate: ((roomCode: string, data: Record<string, unknown>) => void) | null;
  onAllTestsPassed: ((matchId: string, winnerUserId: string) => Promise<void>) | null;
}

let matchHooks: SubmissionMatchHooks = {
  onSubmissionUpdate: null,
  onAllTestsPassed: null,
};

export function registerSubmissionMatchHooks(hooks: Partial<SubmissionMatchHooks>): void {
  matchHooks = { ...matchHooks, ...hooks };
}

async function loadActiveMatchAndProblem(matchId: string, userId: string) {
  if (!isValidUuid(matchId)) {
    throw new AppError('Invalid matchId', 400);
  }
  const db = getDb();
  const [match] = await db
    .select()
    .from(schema.matches)
    .where(eq(schema.matches.id, matchId))
    .limit(1);

  if (!match) {
    throw new AppError('Match not found', 404);
  }
  if (match.status !== 'active') {
    throw new AppError('Match is not currently active', 400);
  }

  const [participant] = await db
    .select()
    .from(schema.matchPlayers)
    .where(and(eq(schema.matchPlayers.matchId, match.id), eq(schema.matchPlayers.userId, userId)))
    .limit(1);

  if (!participant) {
    throw new AppError('You are not a participant in this match', 403);
  }

  if (!match.problemId) {
    throw new AppError('No problem assigned to this match yet', 400);
  }

  const [problem] = await db
    .select()
    .from(schema.problems)
    .where(eq(schema.problems.id, match.problemId))
    .limit(1);

  if (!problem) {
    throw new AppError('Match problem not found', 404);
  }

  return { match, problem, participant };
}

export async function runSampleTests(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const { matchId, language, code } = req.body as z.infer<typeof submissionSchema>;
    const { match, problem } = await loadActiveMatchAndProblem(matchId, req.user!.id);

    const execution = await executeBatch({
      code,
      language,
      testCases: problem.sampleTests,
      timeLimitSec: problem.timeLimitSec,
      memoryLimitKb: problem.memoryLimitKb,
    });

    const db = getDb();
    await db.insert(schema.submissions).values({
      userId: req.user!.id,
      matchId: match.id,
      problemId: problem.id,
      code,
      language,
      mode: 'run',
      verdict: execution.overallVerdict,
      testsPassed: execution.testsPassed,
      totalTests: execution.totalTests,
      runtimeMs: execution.runtimeMs,
      memoryKb: execution.memoryKb,
    });

    return res.status(200).json({
      verdict: execution.overallVerdict,
      testsPassed: execution.testsPassed,
      totalTests: execution.totalTests,
      runtimeMs: execution.runtimeMs,
      memoryKb: execution.memoryKb,
      results: execution.results,
    });
  } catch (err) {
    return next(err);
  }
}

export async function submitSolution(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const { matchId, language, code } = req.body as z.infer<typeof submissionSchema>;
    const { match, problem, participant } = await loadActiveMatchAndProblem(matchId, req.user!.id);

    if (matchHooks.onSubmissionUpdate) {
      matchHooks.onSubmissionUpdate(match.roomCode, {
        userId: req.user!.id,
        status: 'running',
        verdict: 'Pending',
        testsPassed: 0,
        totalTests: problem.hiddenTests.length,
        timestamp: Date.now(),
      });
    }

    const execution = await executeBatch({
      code,
      language,
      testCases: problem.hiddenTests,
      timeLimitSec: problem.timeLimitSec,
      memoryLimitKb: problem.memoryLimitKb,
    });

    const db = getDb();
    const [submission] = await db
      .insert(schema.submissions)
      .values({
        userId: req.user!.id,
        matchId: match.id,
        problemId: problem.id,
        code,
        language,
        mode: 'submit',
        verdict: execution.overallVerdict,
        testsPassed: execution.testsPassed,
        totalTests: execution.totalTests,
        runtimeMs: execution.runtimeMs,
        memoryKb: execution.memoryKb,
      })
      .returning();

    const nextBest = Math.max(participant.bestTestsPassed, execution.testsPassed);
    await db
      .update(schema.matchPlayers)
      .set({
        bestTestsPassed: nextBest,
        totalTests: execution.totalTests,
        lastVerdict: execution.overallVerdict,
      })
      .where(eq(schema.matchPlayers.id, participant.id));

    if (matchHooks.onSubmissionUpdate) {
      matchHooks.onSubmissionUpdate(match.roomCode, {
        userId: req.user!.id,
        status: 'submitted',
        verdict: execution.overallVerdict,
        testsPassed: execution.testsPassed,
        totalTests: execution.totalTests,
        timestamp: Date.now(),
      });
    }

    if (
      execution.totalTests > 0 &&
      execution.testsPassed === execution.totalTests &&
      matchHooks.onAllTestsPassed
    ) {
      await matchHooks.onAllTestsPassed(match.id, req.user!.id);
    }

    return res.status(200).json({
      submission: {
        id: submission.id,
        _id: submission.id,
        verdict: submission.verdict,
        testsPassed: submission.testsPassed,
        totalTests: submission.totalTests,
        runtimeMs: submission.runtimeMs,
        memoryKb: submission.memoryKb,
        createdAt: submission.createdAt,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function runPracticeSampleTests(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const { problemId, language, code } = req.body as z.infer<typeof practiceSubmissionSchema>;
    if (!isValidUuid(problemId)) {
      throw new AppError('Invalid problemId', 400);
    }
    const db = getDb();
    const [problem] = await db
      .select()
      .from(schema.problems)
      .where(and(eq(schema.problems.id, problemId), eq(schema.problems.isActive, true)))
      .limit(1);

    if (!problem) {
      throw new AppError('Problem not found', 404);
    }

    const execution = await executeBatch({
      code,
      language,
      testCases: problem.sampleTests,
      timeLimitSec: problem.timeLimitSec,
      memoryLimitKb: problem.memoryLimitKb,
    });

    await db.insert(schema.submissions).values({
      userId: req.user!.id,
      matchId: null,
      isPractice: true,
      problemId: problem.id,
      code,
      language,
      mode: 'run',
      verdict: execution.overallVerdict,
      testsPassed: execution.testsPassed,
      totalTests: execution.totalTests,
      runtimeMs: execution.runtimeMs,
      memoryKb: execution.memoryKb,
    });

    return res.status(200).json({
      verdict: execution.overallVerdict,
      testsPassed: execution.testsPassed,
      totalTests: execution.totalTests,
      runtimeMs: execution.runtimeMs,
      memoryKb: execution.memoryKb,
      results: execution.results,
    });
  } catch (err) {
    return next(err);
  }
}

export async function submitPracticeSolution(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const { problemId, language, code } = req.body as z.infer<typeof practiceSubmissionSchema>;
    if (!isValidUuid(problemId)) {
      throw new AppError('Invalid problemId', 400);
    }
    const db = getDb();
    const [problem] = await db
      .select()
      .from(schema.problems)
      .where(and(eq(schema.problems.id, problemId), eq(schema.problems.isActive, true)))
      .limit(1);

    if (!problem) {
      throw new AppError('Problem not found', 404);
    }

    const execution = await executeBatch({
      code,
      language,
      testCases: problem.hiddenTests,
      timeLimitSec: problem.timeLimitSec,
      memoryLimitKb: problem.memoryLimitKb,
    });

    const [submission] = await db
      .insert(schema.submissions)
      .values({
        userId: req.user!.id,
        matchId: null,
        isPractice: true,
        problemId: problem.id,
        code,
        language,
        mode: 'submit',
        verdict: execution.overallVerdict,
        testsPassed: execution.testsPassed,
        totalTests: execution.totalTests,
        runtimeMs: execution.runtimeMs,
        memoryKb: execution.memoryKb,
      })
      .returning();

    if (execution.overallVerdict === 'Accepted') {
      await db
        .insert(schema.userSolvedProblems)
        .values({
          userId: req.user!.id,
          problemId: problem.id,
        })
        .onConflictDoNothing();
    }

    return res.status(200).json({
      submission: {
        id: submission.id,
        _id: submission.id,
        verdict: submission.verdict,
        testsPassed: submission.testsPassed,
        totalTests: submission.totalTests,
        runtimeMs: submission.runtimeMs,
        memoryKb: submission.memoryKb,
        createdAt: submission.createdAt,
      },
    });
  } catch (err) {
    return next(err);
  }
}
