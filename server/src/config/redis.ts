import { Redis } from 'ioredis';
import { env } from './env.js';

export interface RedisClientLike {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlSec?: number): Promise<void>;
  del(...keys: string[]): Promise<number>;
  zadd(key: string, score: number, member: string): Promise<number>;
  zrem(key: string, ...members: string[]): Promise<number>;
  zrangeWithScores(key: string): Promise<Array<{ member: string; score: number }>>;
  zcard(key: string): Promise<number>;
  hset(key: string, data: Record<string, string | number>): Promise<void>;
  hgetall(key: string): Promise<Record<string, string>>;
  incrWithExpiry(key: string, windowSec: number): Promise<number>;
  flushPrefix(prefix: string): Promise<void>;
  ping(): Promise<boolean>;
  getStatus(): 'connected' | 'memory' | 'disconnected';
  quit(): Promise<void>;
}

class InMemoryRedis implements RedisClientLike {
  private kv = new Map<string, { value: string; expiresAt: number | null }>();
  private zsets = new Map<string, Map<string, number>>();
  private hashes = new Map<string, Record<string, string>>();

  private isExpired(expiresAt: number | null): boolean {
    return expiresAt !== null && Date.now() > expiresAt;
  }

  async get(key: string): Promise<string | null> {
    const entry = this.kv.get(key);
    if (!entry) return null;
    if (this.isExpired(entry.expiresAt)) {
      this.kv.delete(key);
      return null;
    }
    return entry.value;
  }

  async set(key: string, value: string, ttlSec?: number): Promise<void> {
    const expiresAt = ttlSec && ttlSec > 0 ? Date.now() + ttlSec * 1000 : null;
    this.kv.set(key, { value, expiresAt });
  }

  async del(...keys: string[]): Promise<number> {
    let removed = 0;
    for (const key of keys) {
      if (this.kv.delete(key)) removed += 1;
      if (this.zsets.delete(key)) removed += 1;
      if (this.hashes.delete(key)) removed += 1;
    }
    return removed;
  }

  async zadd(key: string, score: number, member: string): Promise<number> {
    let set = this.zsets.get(key);
    if (!set) {
      set = new Map();
      this.zsets.set(key, set);
    }
    const isNew = !set.has(member);
    set.set(member, score);
    return isNew ? 1 : 0;
  }

  async zrem(key: string, ...members: string[]): Promise<number> {
    const set = this.zsets.get(key);
    if (!set) return 0;
    let removed = 0;
    for (const m of members) {
      if (set.delete(m)) removed += 1;
    }
    return removed;
  }

  async zrangeWithScores(key: string): Promise<Array<{ member: string; score: number }>> {
    const set = this.zsets.get(key);
    if (!set) return [];
    return Array.from(set.entries())
      .map(([member, score]) => ({ member, score }))
      .sort((a, b) => a.score - b.score);
  }

  async zcard(key: string): Promise<number> {
    return this.zsets.get(key)?.size ?? 0;
  }

  async hset(key: string, data: Record<string, string | number>): Promise<void> {
    const existing = this.hashes.get(key) || {};
    for (const [field, val] of Object.entries(data)) {
      existing[field] = String(val);
    }
    this.hashes.set(key, existing);
  }

  async hgetall(key: string): Promise<Record<string, string>> {
    return { ...(this.hashes.get(key) || {}) };
  }

  async incrWithExpiry(key: string, windowSec: number): Promise<number> {
    const current = await this.get(key);
    if (current === null) {
      await this.set(key, '1', windowSec);
      return 1;
    }
    const next = Number.parseInt(current, 10) + 1;
    const entry = this.kv.get(key);
    this.kv.set(key, {
      value: String(next),
      expiresAt: entry?.expiresAt ?? Date.now() + windowSec * 1000,
    });
    return next;
  }

  async flushPrefix(prefix: string): Promise<void> {
    for (const key of this.kv.keys()) {
      if (key.startsWith(prefix)) this.kv.delete(key);
    }
  }

  async ping(): Promise<boolean> {
    return true;
  }

  getStatus(): 'connected' | 'memory' | 'disconnected' {
    return 'memory';
  }

  async quit(): Promise<void> {
    this.kv.clear();
    this.zsets.clear();
    this.hashes.clear();
  }
}

class IoRedisWrapper implements RedisClientLike {
  private client: Redis;
  private connected = false;

  constructor(url: string) {
    const isTls = url.startsWith('rediss://');
    this.client = new Redis(url, {
      maxRetriesPerRequest: 3,
      lazyConnect: true,
      tls: isTls ? { rejectUnauthorized: false } : undefined,
      retryStrategy: (times: number) => Math.min(times * 200, 3000),
    });
    this.client.on('ready', () => {
      this.connected = true;
    });
    this.client.on('close', () => {
      this.connected = false;
    });
    this.client.on('error', (err: Error) => {
      console.warn('Redis error:', err.message);
    });
  }

  async connect(): Promise<void> {
    await this.client.connect();
    await this.client.ping();
    this.connected = true;
  }

  async get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  async set(key: string, value: string, ttlSec?: number): Promise<void> {
    if (ttlSec && ttlSec > 0) {
      await this.client.set(key, value, 'EX', ttlSec);
    } else {
      await this.client.set(key, value);
    }
  }

  async del(...keys: string[]): Promise<number> {
    if (keys.length === 0) return 0;
    return this.client.del(...keys);
  }

  async zadd(key: string, score: number, member: string): Promise<number> {
    return this.client.zadd(key, score, member);
  }

  async zrem(key: string, ...members: string[]): Promise<number> {
    if (members.length === 0) return 0;
    return this.client.zrem(key, ...members);
  }

  async zrangeWithScores(key: string): Promise<Array<{ member: string; score: number }>> {
    const raw = await this.client.zrange(key, 0, -1, 'WITHSCORES');
    const out: Array<{ member: string; score: number }> = [];
    for (let i = 0; i < raw.length; i += 2) {
      out.push({ member: raw[i], score: Number(raw[i + 1]) });
    }
    return out;
  }

  async zcard(key: string): Promise<number> {
    return this.client.zcard(key);
  }

  async hset(key: string, data: Record<string, string | number>): Promise<void> {
    await this.client.hset(key, data);
  }

  async hgetall(key: string): Promise<Record<string, string>> {
    return this.client.hgetall(key);
  }

  async incrWithExpiry(key: string, windowSec: number): Promise<number> {
    const count = await this.client.incr(key);
    if (count === 1) {
      await this.client.expire(key, windowSec);
    }
    return count;
  }

  async flushPrefix(prefix: string): Promise<void> {
    const keys = await this.client.keys(`${prefix}*`);
    if (keys.length > 0) {
      await this.client.del(...keys);
    }
  }

  async ping(): Promise<boolean> {
    try {
      const res = await this.client.ping();
      return res === 'PONG';
    } catch {
      return false;
    }
  }

  getStatus(): 'connected' | 'memory' | 'disconnected' {
    return this.connected ? 'connected' : 'disconnected';
  }

  async quit(): Promise<void> {
    await this.client.quit();
    this.connected = false;
  }
}

let redisInstance: RedisClientLike = new InMemoryRedis();

export async function connectRedis(): Promise<RedisClientLike> {
  if (env.USE_IN_MEMORY_REDIS || process.env.USE_IN_MEMORY_REDIS === 'true' || !env.REDIS_URL) {
    redisInstance = new InMemoryRedis();
    return redisInstance;
  }

  const wrapper = new IoRedisWrapper(env.REDIS_URL);
  try {
    await wrapper.connect();
    redisInstance = wrapper;
    return redisInstance;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn(`Redis connection failed (${msg}). Falling back to in-memory store.`);
    redisInstance = new InMemoryRedis();
    return redisInstance;
  }
}

export function getRedis(): RedisClientLike {
  return redisInstance;
}

export async function disconnectRedis(): Promise<void> {
  await redisInstance.quit();
}
