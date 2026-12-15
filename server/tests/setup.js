import { connectDB, disconnectDB, getDb, schema } from '../dist/server/src/db/index.js';
import { connectRedis, disconnectRedis, getRedis } from '../dist/server/src/config/redis.js';

export async function startTestDb() {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test-jwt-secret-key';
  process.env.JUDGE0_MOCK = 'true';
  process.env.USE_IN_MEMORY_DB = 'true';
  process.env.USE_IN_MEMORY_REDIS = 'true';

  await connectDB();
  await connectRedis();
}

export async function clearTestDb() {
  const db = getDb();
  await db.delete(schema.submissions);
  await db.delete(schema.matchPlayers);
  await db.delete(schema.matches);
  await db.delete(schema.userSolvedProblems);
  await db.delete(schema.externalProblems);
  await db.delete(schema.problems);
  await db.delete(schema.users);
  await db.delete(schema.visitors);
  await db.delete(schema.siteMetrics);
  await getRedis().flushPrefix('leaderboard:');
  await getRedis().flushPrefix('analytics:');
}

export async function stopTestDb() {
  await disconnectRedis();
  await disconnectDB();
}
