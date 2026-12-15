import http from 'http';
import { count } from 'drizzle-orm';
import app from './app.js';
import { connectDB, disconnectDB, getDb, schema } from './db/index.js';
import { connectRedis, disconnectRedis } from './config/redis.js';
import { env } from './config/env.js';
import { initSocketServer } from './sockets/index.js';
import { clearAllTimers } from './services/matchManager.js';
import { matchmakingService } from './services/matchmakingService.js';
import { seedDatabase, seedProblemsOnly } from './seeds/seed.js';
import { syncExternalCatalog } from './services/catalogSyncService.js';

let server: http.Server | null = null;
let io: ReturnType<typeof initSocketServer> | null = null;

async function start() {
  await connectDB();
  await connectRedis();

  const db = getDb();
  const [problemCountRow] = await db.select({ total: count() }).from(schema.problems);
  const problemCount = Number(problemCountRow?.total || 0);

  if (env.USE_IN_MEMORY_DB && problemCount === 0) {
    await seedDatabase();
  } else {
    await seedProblemsOnly({ onlyMissing: true });
  }

  const [extCountRow] = await db.select({ total: count() }).from(schema.externalProblems);
  if (Number(extCountRow?.total || 0) === 0) {
    syncExternalCatalog({ limit: 2500, includeCodeforces: true }).catch((err) => {
      console.warn('Background external catalog sync failed:', err instanceof Error ? err.message : err);
    });
  }

  server = http.createServer(app);
  io = initSocketServer(server);

  server.listen(env.PORT, '0.0.0.0', () => {
    console.log(`CodeArena server listening on port ${env.PORT} (${env.NODE_ENV})`);
  });
}

async function shutdown(signal: string) {
  console.log(`${signal} received. Shutting down gracefully...`);
  await matchmakingService.stop();
  clearAllTimers();
  if (io) {
    io.close();
  }
  if (server) {
    await new Promise<void>((resolve) => server!.close(() => resolve()));
  }
  await disconnectRedis();
  await disconnectDB();
  process.exit(0);
}

process.on('SIGINT', () => {
  shutdown('SIGINT').catch(() => process.exit(1));
});
process.on('SIGTERM', () => {
  shutdown('SIGTERM').catch(() => process.exit(1));
});

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
