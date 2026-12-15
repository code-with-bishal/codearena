import type { NextFunction, Request, Response } from 'express';
import { and, arrayContains, count, desc, eq, ilike, or, asc } from 'drizzle-orm';
import { z } from 'zod';
import { getDb, schema } from '../db/index.js';
import { isValidUuid } from '../db/helpers.js';
import { AppError } from '../middleware/errorHandler.js';
import { syncExternalCatalog } from '../services/catalogSyncService.js';
import { formatExternalProblem, sanitizeProblemForClient } from '../services/matchManager.js';
import type { Difficulty, ExternalPlatform } from '../../../shared/types.js';

const sampleTestSchema = z.object({
  input: z.string(),
  expectedOutput: z.string(),
  explanation: z.string().optional().default(''),
});

const hiddenTestSchema = z.object({
  input: z.string(),
  expectedOutput: z.string(),
});

const starterCodeSchema = z
  .object({
    cpp: z.string().optional().default(''),
    java: z.string().optional().default(''),
    python: z.string().optional().default(''),
    javascript: z.string().optional().default(''),
  })
  .optional()
  .default({ cpp: '', java: '', python: '', javascript: '' });

export const createProblemSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, 'Slug may contain only lowercase letters, numbers, and hyphens')
    .optional(),
  statement: z.string().trim().min(10, 'Problem statement is required'),
  constraints: z.string().optional().default(''),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']),
  tags: z.array(z.string().trim().min(1)).min(1, 'At least one tag is required'),
  timeLimitSec: z.number().min(0.5).max(15).optional().default(2),
  memoryLimitKb: z.number().min(16000).max(1024000).optional().default(256000),
  starterCode: starterCodeSchema,
  sampleTests: z.array(sampleTestSchema).min(1, 'At least one sample test is required'),
  hiddenTests: z.array(hiddenTestSchema).min(1, 'At least one hidden test is required'),
  sourceTrack: z.string().trim().optional().default('CodeArena Track'),
  acceptanceRate: z.number().min(0).max(100).optional().default(52),
  isActive: z.boolean().optional().default(true),
});

export const updateProblemSchema = createProblemSchema.partial();

function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function listProblems(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const difficulty = req.query.difficulty ? String(req.query.difficulty) : undefined;
    const tag = req.query.tag ? String(req.query.tag) : undefined;
    const search = req.query.search ? String(req.query.search).trim() : undefined;
    const includeInactive = req.query.includeInactive === 'true';

    const conditions = [];
    if (!(req.user?.role === 'admin' && includeInactive)) {
      conditions.push(eq(schema.problems.isActive, true));
    }
    if (difficulty && ['Easy', 'Medium', 'Hard'].includes(difficulty)) {
      conditions.push(eq(schema.problems.difficulty, difficulty as Difficulty));
    }
    if (tag) {
      conditions.push(arrayContains(schema.problems.tags, [tag]));
    }
    if (search) {
      conditions.push(ilike(schema.problems.title, `%${search}%`));
    }

    const db = getDb();
    const rows =
      conditions.length > 0
        ? await db
            .select()
            .from(schema.problems)
            .where(and(...conditions))
            .orderBy(desc(schema.problems.createdAt))
        : await db.select().from(schema.problems).orderBy(desc(schema.problems.createdAt));

    let filtered = rows;
    if (search) {
      const q = search.toLowerCase();
      filtered = rows.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
      );
    }

    return res.status(200).json({
      problems: filtered.map((p) => sanitizeProblemForClient(p)),
    });
  } catch (err) {
    return next(err);
  }
}

export async function getProblemById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const id = String(req.params.id);
    if (!isValidUuid(id)) {
      throw new AppError('Invalid problem ID', 400);
    }
    const db = getDb();
    const [problem] = await db
      .select()
      .from(schema.problems)
      .where(and(eq(schema.problems.id, id), eq(schema.problems.isActive, true)))
      .limit(1);

    if (!problem) {
      throw new AppError('Problem not found', 404);
    }
    return res.status(200).json({ problem: sanitizeProblemForClient(problem) });
  } catch (err) {
    return next(err);
  }
}

export async function getAdminProblemById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const id = String(req.params.id);
    if (!isValidUuid(id)) {
      throw new AppError('Invalid problem ID', 400);
    }
    const db = getDb();
    const [problem] = await db
      .select()
      .from(schema.problems)
      .where(eq(schema.problems.id, id))
      .limit(1);

    if (!problem) {
      throw new AppError('Problem not found', 404);
    }
    return res.status(200).json({ problem: { ...problem, _id: problem.id } });
  } catch (err) {
    return next(err);
  }
}

export async function createProblem(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const payload = { ...(req.body as z.infer<typeof createProblemSchema>) };
    const slug = payload.slug || slugifyTitle(payload.title);
    const db = getDb();

    const [problem] = await db
      .insert(schema.problems)
      .values({
        title: payload.title,
        slug,
        statement: payload.statement,
        constraints: payload.constraints,
        difficulty: payload.difficulty,
        tags: payload.tags,
        timeLimitSec: Math.round(payload.timeLimitSec),
        memoryLimitKb: Math.round(payload.memoryLimitKb),
        starterCode: payload.starterCode,
        sampleTests: payload.sampleTests,
        hiddenTests: payload.hiddenTests,
        sourceTrack: payload.sourceTrack,
        acceptanceRate: payload.acceptanceRate,
        isActive: payload.isActive,
        createdBy: req.user?.id || null,
      })
      .returning();

    return res.status(201).json({ problem: sanitizeProblemForClient(problem) });
  } catch (err) {
    return next(err);
  }
}

export async function updateProblem(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const id = String(req.params.id);
    if (!isValidUuid(id)) {
      throw new AppError('Invalid problem ID', 400);
    }
    const payload = { ...(req.body as z.infer<typeof updateProblemSchema>) };
    if (payload.title && !payload.slug) {
      delete payload.slug;
    }

    const db = getDb();
    const [problem] = await db
      .update(schema.problems)
      .set({
        ...payload,
        ...(payload.timeLimitSec !== undefined
          ? { timeLimitSec: Math.round(payload.timeLimitSec) }
          : {}),
        ...(payload.memoryLimitKb !== undefined
          ? { memoryLimitKb: Math.round(payload.memoryLimitKb) }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(schema.problems.id, id))
      .returning();

    if (!problem) {
      throw new AppError('Problem not found', 404);
    }

    return res.status(200).json({ problem: { ...problem, _id: problem.id } });
  } catch (err) {
    return next(err);
  }
}

export async function deleteProblem(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const id = String(req.params.id);
    if (!isValidUuid(id)) {
      throw new AppError('Invalid problem ID', 400);
    }
    const hardDelete = req.query.hard === 'true';
    const db = getDb();

    let deletedId: string | null = null;
    if (hardDelete) {
      const [row] = await db
        .delete(schema.problems)
        .where(eq(schema.problems.id, id))
        .returning({ id: schema.problems.id });
      deletedId = row?.id ?? null;
    } else {
      const [row] = await db
        .update(schema.problems)
        .set({ isActive: false, updatedAt: new Date() })
        .where(eq(schema.problems.id, id))
        .returning({ id: schema.problems.id });
      deletedId = row?.id ?? null;
    }

    if (!deletedId) {
      throw new AppError('Problem not found', 404);
    }

    return res.status(200).json({
      message: hardDelete ? 'Problem permanently deleted' : 'Problem archived',
      id: deletedId,
    });
  } catch (err) {
    return next(err);
  }
}

export async function listExternalProblems(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const platform = req.query.platform ? String(req.query.platform) : undefined;
    const difficulty = req.query.difficulty ? String(req.query.difficulty) : undefined;
    const tag = req.query.tag ? String(req.query.tag) : undefined;
    const search = req.query.search ? String(req.query.search).trim() : undefined;
    const pageNum = Math.max(1, Number.parseInt(String(req.query.page || '1'), 10) || 1);
    const limitNum = Math.min(100, Math.max(1, Number.parseInt(String(req.query.limit || '30'), 10) || 30));
    const offset = (pageNum - 1) * limitNum;

    const conditions = [];
    if (
      platform &&
      ['Codeforces', 'LeetCode', 'HackerRank', 'GeeksforGeeks'].includes(platform)
    ) {
      conditions.push(eq(schema.externalProblems.platform, platform as ExternalPlatform));
    }
    if (difficulty && ['Easy', 'Medium', 'Hard'].includes(difficulty)) {
      conditions.push(eq(schema.externalProblems.difficulty, difficulty as Difficulty));
    }
    if (tag) {
      conditions.push(arrayContains(schema.externalProblems.tags, [tag]));
    }
    if (search) {
      conditions.push(
        or(
          ilike(schema.externalProblems.title, `%${search}%`),
          ilike(schema.externalProblems.code, `%${search}%`)
        )!
      );
    }

    const db = getDb();
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [rows, totalRows, countsRows] = await Promise.all([
      whereClause
        ? db
            .select()
            .from(schema.externalProblems)
            .where(whereClause)
            .orderBy(
              desc(schema.externalProblems.solvedCount),
              asc(schema.externalProblems.rating),
              asc(schema.externalProblems.title)
            )
            .limit(limitNum)
            .offset(offset)
        : db
            .select()
            .from(schema.externalProblems)
            .orderBy(
              desc(schema.externalProblems.solvedCount),
              asc(schema.externalProblems.rating),
              asc(schema.externalProblems.title)
            )
            .limit(limitNum)
            .offset(offset),
      whereClause
        ? db.select({ total: count() }).from(schema.externalProblems).where(whereClause)
        : db.select({ total: count() }).from(schema.externalProblems),
      db
        .select({
          platform: schema.externalProblems.platform,
          cnt: count(),
        })
        .from(schema.externalProblems)
        .groupBy(schema.externalProblems.platform),
    ]);

    const total = Number(totalRows[0]?.total || 0);
    const platformCounts: Record<string, number> = {};
    for (const row of countsRows) {
      platformCounts[row.platform] = Number(row.cnt);
    }

    return res.status(200).json({
      problems: rows.map((r) => formatExternalProblem(r)),
      total,
      page: pageNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
      platformCounts,
    });
  } catch (err) {
    return next(err);
  }
}

export async function syncExternalProblems(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const body = (req.body || {}) as { limit?: number; includeCodeforces?: boolean };
    const limit = Math.min(5000, Math.max(100, Number(body.limit) || 2500));
    const summary = await syncExternalCatalog({
      limit,
      includeCodeforces: body.includeCodeforces !== false,
      silent: false,
    });
    return res.status(200).json({ summary });
  } catch (err) {
    return next(err);
  }
}
