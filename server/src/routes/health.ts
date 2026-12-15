import { Router } from 'express';
import { getDbStatus } from '../db/index.js';
import { getRedis } from '../config/redis.js';

const router = Router();

router.get('/', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    db: getDbStatus(),
    redis: getRedis().getStatus(),
    uptime: Math.floor(process.uptime()),
  });
});

export default router;
