import { eq } from 'drizzle-orm';
import { getDb, schema } from './index.js';
import type { UserPublic } from '../../../shared/types.js';

export type DbUserRow = typeof schema.users.$inferSelect;

export async function toSafeUser(user: DbUserRow): Promise<UserPublic> {
  const db = getDb();
  const solvedRows = await db
    .select({ problemId: schema.userSolvedProblems.problemId })
    .from(schema.userSolvedProblems)
    .where(eq(schema.userSolvedProblems.userId, user.id));

  return {
    id: user.id,
    _id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar,
    authProvider: user.authProvider,
    codeforcesHandle: user.codeforcesHandle,
    rating: user.rating,
    wins: user.wins,
    losses: user.losses,
    draws: user.draws,
    solvedProblems: solvedRows.map((r) => r.problemId),
    createdAt: user.createdAt,
  };
}

export function isValidUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );
}
