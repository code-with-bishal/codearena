import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const parsePositiveInt = (val: string | undefined, fallback: number): number => {
  const parsed = Number.parseInt(val ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

export const env = {
  PORT: parsePositiveInt(process.env.PORT, 5000),
  NODE_ENV: process.env.NODE_ENV || 'development',
  DATABASE_URL:
    process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/codearena',
  REDIS_URL: process.env.REDIS_URL || '',
  USE_IN_MEMORY_DB: process.env.USE_IN_MEMORY_DB === 'true',
  USE_IN_MEMORY_REDIS: process.env.USE_IN_MEMORY_REDIS === 'true' || !process.env.REDIS_URL,
  JWT_SECRET:
    process.env.JWT_SECRET ||
    (process.env.NODE_ENV === 'production' ? '' : 'dev-insecure-jwt-secret-change-me'),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  CLIENT_URL: (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, ''),
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || '',
  TURNSTILE_SECRET_KEY: process.env.TURNSTILE_SECRET_KEY || '',
  JUDGE0_MOCK: process.env.JUDGE0_MOCK !== 'false',
  JUDGE0_API_URL: (process.env.JUDGE0_API_URL || 'https://judge0-ce.p.rapidapi.com').replace(
    /\/+$/,
    ''
  ),
  JUDGE0_API_KEY: process.env.JUDGE0_API_KEY || '',
  JUDGE0_API_HOST: process.env.JUDGE0_API_HOST || 'judge0-ce.p.rapidapi.com',
  JUDGE0_LANG_CPP: parsePositiveInt(process.env.JUDGE0_LANG_CPP, 54),
  JUDGE0_LANG_JAVA: parsePositiveInt(process.env.JUDGE0_LANG_JAVA, 62),
  JUDGE0_LANG_PYTHON: parsePositiveInt(process.env.JUDGE0_LANG_PYTHON, 71),
  JUDGE0_LANG_JS: parsePositiveInt(process.env.JUDGE0_LANG_JS, 63),
};

if (env.NODE_ENV === 'production' && !env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be defined in production');
}
