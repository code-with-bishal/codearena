import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z
    .string()
    .min(1)
    .default('postgresql://postgres:postgres@localhost:5432/codearena'),
  DATABASE_URL_UNPOOLED: z.string().optional().default(''),
  REDIS_URL: z.string().optional().default(''),
  USE_IN_MEMORY_DB: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
  USE_IN_MEMORY_REDIS: z.string().optional(),
  JWT_SECRET: z.string().optional(),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  GOOGLE_CLIENT_ID: z.string().default(''),
  TURNSTILE_SECRET_KEY: z.string().default(''),
  JUDGE0_MOCK: z
    .string()
    .optional()
    .transform((v) => v !== 'false'),
  JUDGE0_API_URL: z.string().default('https://judge0-ce.p.rapidapi.com'),
  JUDGE0_API_KEY: z.string().default(''),
  JUDGE0_API_HOST: z.string().default('judge0-ce.p.rapidapi.com'),
  JUDGE0_LANG_CPP: z.coerce.number().int().positive().default(54),
  JUDGE0_LANG_JAVA: z.coerce.number().int().positive().default(62),
  JUDGE0_LANG_PYTHON: z.coerce.number().int().positive().default(71),
  JUDGE0_LANG_JS: z.coerce.number().int().positive().default(63),
});

const parsed = envSchema.parse(process.env);

const jwtSecret =
  parsed.JWT_SECRET ||
  (parsed.NODE_ENV === 'production' ? '' : 'dev-insecure-jwt-secret-change-me');

if (parsed.NODE_ENV === 'production' && !jwtSecret) {
  throw new Error('JWT_SECRET must be defined in production');
}

const allowedOrigins = parsed.CLIENT_URL.split(',')
  .map((s) => s.trim().replace(/\/+$/, ''))
  .filter(Boolean);

export const env = {
  ...parsed,
  DATABASE_URL_UNPOOLED: parsed.DATABASE_URL_UNPOOLED || parsed.DATABASE_URL,
  USE_IN_MEMORY_REDIS: parsed.USE_IN_MEMORY_REDIS === 'true' || !parsed.REDIS_URL,
  JWT_SECRET: jwtSecret,
  CLIENT_URL: allowedOrigins[0] || 'http://localhost:5173',
  ALLOWED_ORIGINS: allowedOrigins,
  JUDGE0_API_URL: parsed.JUDGE0_API_URL.replace(/\/+$/, ''),
};
