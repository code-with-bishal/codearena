import request from 'supertest';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import app from '../dist/server/src/app.js';
import { getDb, schema } from '../dist/server/src/db/index.js';
import { ORIGINAL_PROBLEMS, seedProblemsOnly } from '../dist/server/src/seeds/seed.js';
import { syncExternalCatalog } from '../dist/server/src/services/catalogSyncService.js';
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

describe('Public Problem Catalog & Solo Practice', () => {
  it('serves runnable problems and curated external catalog without authentication', async () => {
    await seedProblemsOnly({ silent: true });
    await syncExternalCatalog({ includeCodeforces: false, silent: true });

    const bankRes = await request(app).get('/api/problems');
    expect(bankRes.status).toBe(200);
    expect(bankRes.body.problems).toHaveLength(ORIGINAL_PROBLEMS.length);

    const extRes = await request(app)
      .get('/api/problems/external')
      .query({ platform: 'LeetCode', limit: 20 });
    expect(extRes.status).toBe(200);
    expect(extRes.body.problems.length).toBeGreaterThan(0);
    expect(extRes.body.problems.every((p) => p.platform === 'LeetCode')).toBe(true);
    expect(extRes.body.platformCounts.LeetCode).toBeGreaterThan(0);
    expect(extRes.body.platformCounts.HackerRank).toBeGreaterThan(0);
    expect(extRes.body.platformCounts.GeeksforGeeks).toBeGreaterThan(0);
  });

  it('allows authenticated solo practice run & submit and marks problem solved on AC', async () => {
    await seedProblemsOnly({ silent: true });
    const db = getDb();
    const passwordHash = await bcrypt.hash('Pass1234!', 10);
    const [user] = await db
      .insert(schema.users)
      .values({
        name: 'Solo Coder',
        email: 'solo@test.dev',
        passwordHash,
      })
      .returning();

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'solo@test.dev', password: 'Pass1234!' });
    const token = login.body.token;

    const [twoSum] = await db
      .select()
      .from(schema.problems)
      .where(eq(schema.problems.slug, 'target-pair-indices'))
      .limit(1);

    const jsSolution = `
      const fs = require('fs');
      const tokens = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);
      const n = Number(tokens[0]), target = Number(tokens[1]);
      const nums = tokens.slice(2, 2 + n).map(Number);
      const map = new Map();
      for (let i = 0; i < n; i++) {
        const need = target - nums[i];
        if (map.has(need)) { console.log(map.get(need) + ' ' + i); break; }
        map.set(nums[i], i);
      }
    `;

    const runRes = await request(app)
      .post('/api/submissions/practice/run')
      .set('Authorization', `Bearer ${token}`)
      .send({ problemId: twoSum.id, language: 'javascript', code: jsSolution });
    expect(runRes.status).toBe(200);
    expect(runRes.body.verdict).toBe('Accepted');

    const submitRes = await request(app)
      .post('/api/submissions/practice')
      .set('Authorization', `Bearer ${token}`)
      .send({ problemId: twoSum.id, language: 'javascript', code: jsSolution });
    expect(submitRes.status).toBe(200);
    expect(submitRes.body.submission.verdict).toBe('Accepted');

    const solvedRows = await db
      .select()
      .from(schema.userSolvedProblems)
      .where(eq(schema.userSolvedProblems.userId, user.id));
    expect(solvedRows.map((r) => r.problemId)).toContain(twoSum.id);
  });
});
