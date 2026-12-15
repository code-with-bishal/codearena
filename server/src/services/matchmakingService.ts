import crypto from 'crypto';
import { eq } from 'drizzle-orm';
import { getDb, schema } from '../db/index.js';
import { getRedis } from '../config/redis.js';
import { getSocketServer } from './matchManager.js';

const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const QUEUE_KEY = 'matchmaking:queue';
const META_PREFIX = 'matchmaking:meta:';

export interface QueueEntry {
  userId: string;
  name: string;
  rating: number;
  socketId: string;
  joinedAt: number;
}

export async function generateUniqueRoomCode(): Promise<string> {
  const db = getDb();
  for (let attempt = 0; attempt < 15; attempt += 1) {
    let code = '';
    for (let i = 0; i < 6; i += 1) {
      code += CHARS[crypto.randomInt(0, CHARS.length)];
    }
    const [existing] = await db
      .select({ id: schema.matches.id })
      .from(schema.matches)
      .where(eq(schema.matches.roomCode, code))
      .limit(1);
    if (!existing) return code;
  }
  throw new Error('Unable to generate unique room code');
}

class MatchmakingService {
  private intervalHandle: NodeJS.Timeout | null = null;

  start(intervalMs = 2000): void {
    if (this.intervalHandle) return;
    this.intervalHandle = setInterval(() => {
      this.processQueue().catch((err) => {
        console.error('Matchmaking error:', err);
      });
    }, intervalMs);
  }

  async stop(): Promise<void> {
    if (this.intervalHandle) {
      clearInterval(this.intervalHandle);
      this.intervalHandle = null;
    }
    const redis = getRedis();
    const members = await redis.zrangeWithScores(QUEUE_KEY);
    if (members.length > 0) {
      await redis.del(QUEUE_KEY, ...members.map((m) => `${META_PREFIX}${m.member}`));
    }
  }

  async enqueue({
    userId,
    name,
    rating,
    socketId,
    joinedAt: customJoinedAt,
  }: {
    userId: string;
    name: string;
    rating: number;
    socketId: string;
    joinedAt?: number;
  }): Promise<QueueEntry> {
    const uid = userId.toString();
    const redis = getRedis();
    const existingMeta = await redis.hgetall(`${META_PREFIX}${uid}`);
    const joinedAt =
      customJoinedAt ?? (existingMeta.joinedAt ? Number(existingMeta.joinedAt) : Date.now());

    await redis.zadd(QUEUE_KEY, rating, uid);
    await redis.hset(`${META_PREFIX}${uid}`, {
      userId: uid,
      name,
      rating,
      socketId,
      joinedAt,
    });

    return {
      userId: uid,
      name,
      rating,
      socketId,
      joinedAt,
    };
  }

  async dequeue(userId: string): Promise<boolean> {
    const uid = userId.toString();
    const redis = getRedis();
    const removed = await redis.zrem(QUEUE_KEY, uid);
    await redis.del(`${META_PREFIX}${uid}`);
    return removed > 0;
  }

  async getQueueSize(): Promise<number> {
    return getRedis().zcard(QUEUE_KEY);
  }

  getAllowedRange(entryA: QueueEntry, entryB: QueueEntry, now = Date.now()): number {
    const maxWaitMs = Math.max(now - entryA.joinedAt, now - entryB.joinedAt);
    const expansions = Math.floor(maxWaitMs / 10000);
    return 150 + expansions * 100;
  }

  async processQueue(now = Date.now()) {
    const redis = getRedis();
    const sorted = await redis.zrangeWithScores(QUEUE_KEY);
    if (sorted.length < 2) return [];

    const entries: QueueEntry[] = [];
    for (const item of sorted) {
      const meta = await redis.hgetall(`${META_PREFIX}${item.member}`);
      entries.push({
        userId: item.member,
        name: meta.name || 'Player',
        rating: Number.isFinite(Number(meta.rating)) ? Number(meta.rating) : item.score,
        socketId: meta.socketId || '',
        joinedAt: meta.joinedAt ? Number(meta.joinedAt) : now,
      });
    }

    const matchedPairs: Array<[QueueEntry, QueueEntry]> = [];
    const removedIds = new Set<string>();

    for (let i = 0; i < entries.length; i += 1) {
      const a = entries[i];
      if (removedIds.has(a.userId)) continue;

      let bestIdx = -1;
      let bestDiff = Infinity;

      for (let j = i + 1; j < entries.length; j += 1) {
        const b = entries[j];
        if (removedIds.has(b.userId)) continue;

        const diff = Math.abs(a.rating - b.rating);
        const allowed = this.getAllowedRange(a, b, now);
        if (diff <= allowed && diff < bestDiff) {
          bestDiff = diff;
          bestIdx = j;
        }
      }

      if (bestIdx !== -1) {
        const b = entries[bestIdx];
        removedIds.add(a.userId);
        removedIds.add(b.userId);
        matchedPairs.push([a, b]);
      }
    }

    if (matchedPairs.length === 0) return [];

    const idsToRemove = Array.from(removedIds);
    await redis.zrem(QUEUE_KEY, ...idsToRemove);
    await redis.del(...idsToRemove.map((id) => `${META_PREFIX}${id}`));

    const db = getDb();
    const createdMatches = [];
    const io = getSocketServer();

    for (const [a, b] of matchedPairs) {
      const roomCode = await generateUniqueRoomCode();
      const match = await db.transaction(async (tx) => {
        const [inserted] = await tx
          .insert(schema.matches)
          .values({
            roomCode,
            mode: 'ranked',
            requestedDifficulty: 'Any',
            durationSec: 900,
            status: 'waiting',
          })
          .returning();

        await tx.insert(schema.matchPlayers).values([
          {
            matchId: inserted.id,
            userId: a.userId,
            slot: 0,
            ready: false,
            connected: true,
            ratingBefore: a.rating,
          },
          {
            matchId: inserted.id,
            userId: b.userId,
            slot: 1,
            ready: false,
            connected: true,
            ratingBefore: b.rating,
          },
        ]);

        return inserted;
      });

      createdMatches.push({ ...match, _id: match.id });

      if (io) {
        io.to(`user:${a.userId}`).emit('matchmaking:found', {
          roomCode,
          matchId: match.id,
        });
        io.to(`user:${b.userId}`).emit('matchmaking:found', {
          roomCode,
          matchId: match.id,
        });
      }
    }

    return createdMatches;
  }
}

export const matchmakingService = new MatchmakingService();
