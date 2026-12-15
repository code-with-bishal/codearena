import { Router } from 'express';
import { sql } from 'drizzle-orm';
import { getDb, getDbStatus } from '../db/index.js';
import { getRedis } from '../config/redis.js';

const router = Router();

router.get('/', async (_req, res) => {
  let dbStatus = getDbStatus();
  if (dbStatus === 'connected') {
    try {
      await getDb().execute(sql`SELECT 1`);
    } catch {
      dbStatus = 'disconnected';
    }
  }

  const redisOk = await getRedis().ping();
  const redisStatus = redisOk ? getRedis().getStatus() : 'disconnected';

  res.status(200).json({
    status: 'ok',
    db: dbStatus,
    redis: redisStatus,
    uptime: Math.floor(process.uptime()),
  });
});

export default router;
