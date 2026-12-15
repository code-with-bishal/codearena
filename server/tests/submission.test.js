import request from 'supertest';
import bcrypt from 'bcryptjs';
import { and, count, eq } from 'drizzle-orm';
import app from '../dist/server/src/app.js';
import { getDb, schema } from '../dist/server/src/db/index.js';
import { ORIGINAL_PROBLEMS } from '../dist/server/src/seeds/seed.js';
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

async function setupActiveMatch() {
  const db = getDb();
  const passwordHash = await bcrypt.hash('Pass1234!', 10);
  const [p1] = await db
    .insert(schema.users)
    .values({ name: 'Player 1', email: 'p1@test.dev', passwordHash })
    .returning();
  const [p2] = await db
    .insert(schema.users)
    .values({ name: 'Player 2', email: 'p2@test.dev', passwordHash })
    .returning();
  await db
    .insert(schema.users)
    .values({ name: 'Outsider', email: 'out@test.dev', passwordHash });

  const p0 = ORIGINAL_PROBLEMS[0];
  const [problem] = await db
    .insert(schema.problems)
    .values({
      title: p0.title,
      slug: p0.slug,
      statement: p0.statement,
      constraints: p0.constraints || '',
      difficulty: p0.difficulty,
      tags: p0.tags,
      timeLimitSec: p0.timeLimitSec,
      memoryLimitKb: p0.memoryLimitKb,
      starterCode: p0.starterCode,
      sampleTests: p0.sampleTests,
      hiddenTests: p0.hiddenTests,
      createdBy: p1.id,
    })
    .returning();

  const [match] = await db
    .insert(schema.matches)
    .values({
      roomCode: 'AB12CD',
      mode: 'private',
      status: 'active',
      problemId: problem.id,
      durationSec: 900,
      startTime: new Date(),
      endTime: new Date(Date.now() + 900000),
    })
    .returning();

  await db.insert(schema.matchPlayers).values([
    { matchId: match.id, userId: p1.id, slot: 0, ready: true },
    { matchId: match.id, userId: p2.id, slot: 1, ready: true },
  ]);

  const login1 = await request(app)
    .post('/api/auth/login')
    .send({ email: 'p1@test.dev', password: 'Pass1234!' });
  const loginOut = await request(app)
    .post('/api/auth/login')
    .send({ email: 'out@test.dev', password: 'Pass1234!' });

  return {
    p1,
    match,
    problem,
    p1Token: login1.body.token,
    outsiderToken: loginOut.body.token,
  };
}

describe('Phase 3: Judge0 Execution & Submission Isolation', () => {
  it('POST /api/submissions/run executes sample tests with real JS and returns per-test details', async () => {
    const { match, p1Token } = await setupActiveMatch();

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

    const res = await request(app)
      .post('/api/submissions/run')
      .set('Authorization', `Bearer ${p1Token}`)
      .send({ matchId: match.id, language: 'javascript', code: jsSolution });

    expect(res.status).toBe(200);
    expect(res.body.verdict).toBe('Accepted');
    expect(res.body.testsPassed).toBe(2);
    expect(res.body.totalTests).toBe(2);
    expect(res.body.results).toHaveLength(2);
    expect(res.body.results[0].expectedOutput).toBe('0 1');
  });

  it('POST /api/submissions evaluates hiddenTests without leaking them and updates Match bestTestsPassed', async () => {
    const { p1, match, p1Token } = await setupActiveMatch();
    const db = getDb();

    const partialRes = await request(app)
      .post('/api/submissions')
      .set('Authorization', `Bearer ${p1Token}`)
      .send({
        matchId: match.id,
        language: 'python',
        code: '# MOCK_PASS_N:3\nprint("0 1")',
      });

    expect(partialRes.status).toBe(200);
    expect(partialRes.body.submission.verdict).toBe('Wrong Answer');
    expect(partialRes.body.submission.testsPassed).toBe(3);
    expect(partialRes.body.submission.totalTests).toBe(5);
    expect(partialRes.body.results).toBeUndefined();

    const ceRes = await request(app)
      .post('/api/submissions')
      .set('Authorization', `Bearer ${p1Token}`)
      .send({
        matchId: match.id,
        language: 'cpp',
        code: '// MOCK_CE',
      });
    expect(ceRes.status).toBe(200);
    expect(ceRes.body.submission.verdict).toBe('Compilation Error');
    expect(ceRes.body.submission.testsPassed).toBe(0);

    const [playerRow] = await db
      .select()
      .from(schema.matchPlayers)
      .where(and(eq(schema.matchPlayers.matchId, match.id), eq(schema.matchPlayers.userId, p1.id)));
    expect(playerRow.bestTestsPassed).toBe(3);

    const [savedCountRow] = await db
      .select({ total: count() })
      .from(schema.submissions)
      .where(and(eq(schema.submissions.matchId, match.id), eq(schema.submissions.mode, 'submit')));
    expect(Number(savedCountRow.total)).toBe(2);
  });

  it('rejects non-participants and inactive matches', async () => {
    const { match, outsiderToken, p1Token } = await setupActiveMatch();
    const db = getDb();

    const outRes = await request(app)
      .post('/api/submissions/run')
      .set('Authorization', `Bearer ${outsiderToken}`)
      .send({ matchId: match.id, language: 'javascript', code: 'console.log(1)' });
    expect(outRes.status).toBe(403);

    await db
      .update(schema.matches)
      .set({ status: 'waiting' })
      .where(eq(schema.matches.id, match.id));

    const inactiveRes = await request(app)
      .post('/api/submissions')
      .set('Authorization', `Bearer ${p1Token}`)
      .send({ matchId: match.id, language: 'javascript', code: 'MOCK_PASS_ALL' });
    expect(inactiveRes.status).toBe(400);
  });
});
