import crypto from 'crypto';
import { jest } from '@jest/globals';
import axios from 'axios';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { count, eq } from 'drizzle-orm';
import app from '../dist/server/src/app.js';
import { env } from '../dist/server/src/config/env.js';
import { getDb, schema } from '../dist/server/src/db/index.js';
import { ORIGINAL_PROBLEMS, seedDatabase } from '../dist/server/src/seeds/seed.js';
import { clearGoogleJwksCache } from '../dist/server/src/services/googleAuthService.js';
import { clearTestDb, startTestDb, stopTestDb } from './setup.js';

beforeAll(async () => {
  await startTestDb();
});

beforeEach(async () => {
  await clearTestDb();
});

afterAll(async () => {
  await stopTestDb();
});

describe('Phase 1: Health, Seed & Auth API', () => {
  it('GET /api/health returns connected status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.db).toBe('connected');
    expect(typeof res.body.uptime).toBe('number');
  });

  it('POST /api/auth/register creates user, hashes password, and omits passwordHash', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@codearena.dev',
      password: 'Password123!',
    });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe('ada@codearena.dev');
    expect(res.body.user.role).toBe('user');
    expect(res.body.user.rating).toBe(1200);
    expect(res.body.user.passwordHash).toBeUndefined();

    const db = getDb();
    const [dbUser] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, 'ada@codearena.dev'))
      .limit(1);
    expect(dbUser.passwordHash).not.toBe('Password123!');
  });

  it('POST /api/auth/register rejects duplicate email and invalid payloads', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@codearena.dev',
      password: 'Password123!',
    });

    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Ada 2',
      email: 'ada@codearena.dev',
      password: 'Password123!',
    });
    expect(dupRes.status).toBe(409);

    const badRes = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123',
    });
    expect(badRes.status).toBe(400);

    const weakPwRes = await request(app).post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada2@codearena.dev',
      password: 'password123',
    });
    expect(weakPwRes.status).toBe(400);
    expect(weakPwRes.body.error).toMatch(/uppercase/i);
  });

  it('POST /api/auth/login verifies credentials and GET /api/auth/me returns user', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Grace Hopper',
      email: 'grace@codearena.dev',
      password: 'Password123!',
    });

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'grace@codearena.dev',
      password: 'WrongPassword',
    });
    expect(badLogin.status).toBe(401);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'grace@codearena.dev',
      password: 'Password123!',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.token).toBeTruthy();
    expect(loginRes.body.user.passwordHash).toBeUndefined();

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe('grace@codearena.dev');

    const unauthMe = await request(app).get('/api/auth/me');
    expect(unauthMe.status).toBe(401);
  });

  it('seedDatabase inserts curated problems without exposing hiddenTests by default', async () => {
    await seedDatabase({ silent: true });

    const db = getDb();
    const [countRow] = await db.select({ total: count() }).from(schema.problems);
    expect(Number(countRow.total)).toBe(ORIGINAL_PROBLEMS.length);

    const listRes = await request(app).get('/api/problems');
    const problem = listRes.body.problems.find((p) => p.slug === 'target-pair-indices');
    expect(problem).toBeTruthy();
    expect(problem.hiddenTests).toBeUndefined();

    const [problemWithHidden] = await db
      .select()
      .from(schema.problems)
      .where(eq(schema.problems.slug, 'target-pair-indices'))
      .limit(1);
    expect(problemWithHidden.hiddenTests.length).toBeGreaterThanOrEqual(5);
  });

  it('POST /api/auth/google creates or links a Google user and blocks password login for Google-only accounts', async () => {
    const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
    const jwk = publicKey.export({ format: 'jwk' });
    jwk.kid = 'test-google-kid';
    jwk.use = 'sig';
    jwk.alg = 'RS256';

    const prevClientId = env.GOOGLE_CLIENT_ID;
    env.GOOGLE_CLIENT_ID = 'test-google-client-id.apps.googleusercontent.com';
    clearGoogleJwksCache();

    const getSpy = jest.spyOn(axios, 'get').mockResolvedValue({
      data: { keys: [jwk] },
      headers: { 'cache-control': 'max-age=3600' },
    });

    try {
      const idToken = jwt.sign(
        {
          sub: 'google-uid-123',
          email: 'linus@codearena.dev',
          email_verified: true,
          name: 'Linus Torvalds',
          picture: 'https://example.com/linus.png',
        },
        privateKey,
        {
          algorithm: 'RS256',
          keyid: 'test-google-kid',
          audience: env.GOOGLE_CLIENT_ID,
          issuer: 'https://accounts.google.com',
          expiresIn: '10m',
        }
      );

      const googleRes = await request(app).post('/api/auth/google').send({ idToken });
      expect(googleRes.status).toBe(200);
      expect(googleRes.body.token).toBeTruthy();
      expect(googleRes.body.user.email).toBe('linus@codearena.dev');
      expect(googleRes.body.user.authProvider).toBe('google');
      expect(googleRes.body.user.avatar).toBe('https://example.com/linus.png');

      // Password login on Google-only account returns helpful 401
      const pwLoginRes = await request(app).post('/api/auth/login').send({
        email: 'linus@codearena.dev',
        password: 'Password123!',
      });
      expect(pwLoginRes.status).toBe(401);
      expect(pwLoginRes.body.error).toMatch(/Google Sign-In/i);

      // Unverified email is rejected
      const unverifiedToken = jwt.sign(
        {
          sub: 'google-uid-999',
          email: 'unverified@codearena.dev',
          email_verified: false,
          name: 'Unverified',
        },
        privateKey,
        {
          algorithm: 'RS256',
          keyid: 'test-google-kid',
          audience: env.GOOGLE_CLIENT_ID,
          issuer: 'https://accounts.google.com',
          expiresIn: '10m',
        }
      );
      const unverifiedRes = await request(app).post('/api/auth/google').send({ idToken: unverifiedToken });
      expect(unverifiedRes.status).toBe(401);
    } finally {
      getSpy.mockRestore();
      env.GOOGLE_CLIENT_ID = prevClientId;
      clearGoogleJwksCache();
    }
  });

  it('verifies Cloudflare Turnstile tokens when enabled', async () => {
    const prevTestTurnstile = process.env.TEST_TURNSTILE;
    const prevSecret = env.TURNSTILE_SECRET_KEY;
    process.env.TEST_TURNSTILE = 'true';
    env.TURNSTILE_SECRET_KEY = '1x0000000000000000000000000000000AA';

    const postSpy = jest.spyOn(axios, 'post');

    try {
      // Missing token
      const missingRes = await request(app).post('/api/auth/login').send({
        email: 'grace@codearena.dev',
        password: 'Password123!',
      });
      expect(missingRes.status).toBe(400);
      expect(missingRes.body.error).toMatch(/CAPTCHA/i);

      // Failed Turnstile check
      postSpy.mockResolvedValueOnce({ data: { success: false } });
      const failRes = await request(app).post('/api/auth/login').send({
        email: 'grace@codearena.dev',
        password: 'Password123!',
        turnstileToken: 'bad-token',
      });
      expect(failRes.status).toBe(400);
      expect(failRes.body.error).toMatch(/CAPTCHA/i);

      // Passing Turnstile check reaches auth controller
      postSpy.mockResolvedValueOnce({ data: { success: true } });
      const passRes = await request(app).post('/api/auth/login').send({
        email: 'missing@codearena.dev',
        password: 'Password123!',
        turnstileToken: 'valid-token',
      });
      expect(passRes.status).toBe(401);
      expect(passRes.body.error).toBe('Invalid email or password');
    } finally {
      postSpy.mockRestore();
      process.env.TEST_TURNSTILE = prevTestTurnstile;
      env.TURNSTILE_SECRET_KEY = prevSecret;
    }
  });
});
