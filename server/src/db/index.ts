import pg from 'pg';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from './schema.js';
import { env } from '../config/env.js';

export type AppDatabase = NodePgDatabase<typeof schema>;

let pool: pg.Pool | null = null;
let pgliteClient: { close: () => Promise<void> } | null = null;
let dbInstance: AppDatabase | null = null;
let dbStatus: 'disconnected' | 'connecting' | 'connected' = 'disconnected';

const INIT_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(60) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT,
  google_id VARCHAR(255) UNIQUE,
  avatar TEXT NOT NULL DEFAULT '',
  auth_provider VARCHAR(20) NOT NULL DEFAULT 'local',
  codeforces_handle VARCHAR(100) NOT NULL DEFAULT '',
  role VARCHAR(20) NOT NULL DEFAULT 'user',
  rating INTEGER NOT NULL DEFAULT 1200,
  wins INTEGER NOT NULL DEFAULT 0,
  losses INTEGER NOT NULL DEFAULT 0,
  draws INTEGER NOT NULL DEFAULT 0,
  last_active_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS problems (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(200) NOT NULL UNIQUE,
  slug VARCHAR(200) NOT NULL UNIQUE,
  statement TEXT NOT NULL,
  constraints TEXT NOT NULL DEFAULT '',
  difficulty VARCHAR(20) NOT NULL,
  tags TEXT[] NOT NULL DEFAULT '{}',
  time_limit_sec INTEGER NOT NULL DEFAULT 2,
  memory_limit_kb INTEGER NOT NULL DEFAULT 256000,
  starter_code JSONB NOT NULL DEFAULT '{"cpp":"","java":"","python":"","javascript":""}'::jsonb,
  sample_tests JSONB NOT NULL DEFAULT '[]'::jsonb,
  hidden_tests JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  source_track VARCHAR(120) NOT NULL DEFAULT 'CodeArena Track',
  acceptance_rate DOUBLE PRECISION NOT NULL DEFAULT 52.0,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_solved_problems (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  problem_id UUID NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  solved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, problem_id)
);

CREATE TABLE IF NOT EXISTS external_problems (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  external_id VARCHAR(160) NOT NULL UNIQUE,
  platform VARCHAR(40) NOT NULL,
  code VARCHAR(80) NOT NULL,
  title VARCHAR(300) NOT NULL,
  difficulty VARCHAR(20) NOT NULL,
  rating INTEGER,
  tags TEXT[] NOT NULL DEFAULT '{}',
  url TEXT NOT NULL,
  solved_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_code VARCHAR(6) NOT NULL UNIQUE,
  mode VARCHAR(20) NOT NULL DEFAULT 'private',
  requested_difficulty VARCHAR(20) NOT NULL DEFAULT 'Any',
  problem_id UUID REFERENCES problems(id) ON DELETE SET NULL,
  external_problem_id UUID REFERENCES external_problems(id) ON DELETE SET NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'waiting',
  duration_sec INTEGER NOT NULL DEFAULT 900,
  auto_duration BOOLEAN NOT NULL DEFAULT TRUE,
  start_time TIMESTAMPTZ,
  end_time TIMESTAMPTZ,
  winner_id UUID REFERENCES users(id) ON DELETE SET NULL,
  is_draw BOOLEAN NOT NULL DEFAULT FALSE,
  end_reason VARCHAR(80) NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS match_players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  slot INTEGER NOT NULL DEFAULT 0,
  ready BOOLEAN NOT NULL DEFAULT FALSE,
  connected BOOLEAN NOT NULL DEFAULT TRUE,
  best_tests_passed INTEGER NOT NULL DEFAULT 0,
  total_tests INTEGER NOT NULL DEFAULT 0,
  last_verdict VARCHAR(40) NOT NULL DEFAULT 'Idle',
  codeforces_handle VARCHAR(100) NOT NULL DEFAULT '',
  tab_switches INTEGER NOT NULL DEFAULT 0,
  rating_before INTEGER,
  rating_after INTEGER,
  rating_delta INTEGER,
  UNIQUE (match_id, user_id)
);

CREATE TABLE IF NOT EXISTS submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  match_id UUID REFERENCES matches(id) ON DELETE CASCADE,
  is_practice BOOLEAN NOT NULL DEFAULT FALSE,
  problem_id UUID NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  language VARCHAR(20) NOT NULL,
  mode VARCHAR(20) NOT NULL,
  verdict VARCHAR(40) NOT NULL DEFAULT 'Pending',
  tests_passed INTEGER NOT NULL DEFAULT 0,
  total_tests INTEGER NOT NULL DEFAULT 0,
  runtime_ms INTEGER NOT NULL DEFAULT 0,
  memory_kb INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS visitors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  visitor_id VARCHAR(64) NOT NULL UNIQUE,
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  visit_count INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS site_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key VARCHAR(64) NOT NULL UNIQUE DEFAULT 'global',
  total_visits INTEGER NOT NULL DEFAULT 0
);
`;

export async function connectDB({
  maxRetries = 5,
  baseDelayMs = 1000,
}: { maxRetries?: number; baseDelayMs?: number } = {}): Promise<AppDatabase> {
  if (dbInstance) {
    return dbInstance;
  }

  dbStatus = 'connecting';

  if (env.USE_IN_MEMORY_DB || process.env.USE_IN_MEMORY_DB === 'true') {
    const { PGlite } = await import('@electric-sql/pglite');
    const { drizzle: drizzlePglite } = await import('drizzle-orm/pglite');
    const client = new PGlite();
    await client.exec(INIT_SCHEMA_SQL);
    pgliteClient = client;
    dbInstance = drizzlePglite(client, { schema }) as unknown as AppDatabase;
    dbStatus = 'connected';
    return dbInstance;
  }

  let attempt = 0;
  const needsSsl =
    env.DATABASE_URL.includes('sslmode=require') ||
    env.DATABASE_URL.includes('neon.tech') ||
    (env.NODE_ENV === 'production' &&
      !env.DATABASE_URL.includes('@postgres:') &&
      !env.DATABASE_URL.includes('@localhost'));

  while (attempt < maxRetries) {
    try {
      attempt += 1;
      const candidatePool = new pg.Pool({
        connectionString: env.DATABASE_URL,
        ssl: needsSsl ? { rejectUnauthorized: false } : false,
        max: 20,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 5000,
      });
      await candidatePool.query('SELECT 1');
      await candidatePool.query(INIT_SCHEMA_SQL);
      pool = candidatePool;
      dbInstance = drizzle(candidatePool, { schema });
      dbStatus = 'connected';
      return dbInstance;
    } catch (err) {
      if (attempt >= maxRetries) {
        dbStatus = 'disconnected';
        throw err;
      }
      const delay = baseDelayMs * Math.pow(2, attempt - 1);
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`PostgreSQL connection attempt ${attempt} failed (${msg}). Retrying in ${delay}ms...`);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw new Error('Failed to connect to PostgreSQL');
}

export function getDb(): AppDatabase {
  if (!dbInstance) {
    throw new Error('Database not initialized. Call connectDB() first.');
  }
  return dbInstance;
}

export async function disconnectDB(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
  if (pgliteClient) {
    await pgliteClient.close();
    pgliteClient = null;
  }
  dbInstance = null;
  dbStatus = 'disconnected';
}

export function getDbStatus(): 'disconnected' | 'connecting' | 'connected' {
  return dbStatus;
}

export { schema };
