import request from 'supertest';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import app from '../dist/server/src/app.js';
import { getDb, schema } from '../dist/server/src/db/index.js';
import { calculateEloRatings } from '../dist/server/src/services/eloService.js';
import { completeMatch } from '../dist/server/src/services/matchManager.js';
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

describe('Phase 5: Elo Service, Leaderboard & User Stats', () => {
  it('computes accurate K=32 Elo changes for equal, upset, and draw outcomes', () => {
    const equalWin = calculateEloRatings(1200, 1200, 1);
    expect(equalWin.playerA.delta).toBe(16);
    expect(equalWin.playerB.delta).toBe(-16);

    const drawEqual = calculateEloRatings(1200, 1200, 0.5);
    expect(drawEqual.playerA.delta).toBe(0);
    expect(drawEqual.playerB.delta).toBe(0);

    const underdogWin = calculateEloRatings(1000, 1400, 1);
    expect(underdogWin.playerA.delta).toBeGreaterThan(25);
    expect(underdogWin.playerB.delta).toBeLessThan(-25);

    const floorCheck = calculateEloRatings(105, 1600, 0);
    expect(floorCheck.playerA.after).toBeGreaterThanOrEqual(100);
  });

  it('persists Elo updates for ranked matches and serves leaderboard + user stats/matches', async () => {
    const db = getDb();
    const passwordHash = await bcrypt.hash('Pass1234!', 10);
    const [u1] = await db
      .insert(schema.users)
      .values({ name: 'Alpha', email: 'alpha@test.dev', passwordHash, rating: 1200 })
      .returning();
    const [u2] = await db
      .insert(schema.users)
      .values({ name: 'Beta', email: 'beta@test.dev', passwordHash, rating: 1200 })
      .returning();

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
        createdBy: u1.id,
      })
      .returning();

    const [match] = await db
      .insert(schema.matches)
      .values({
        roomCode: 'RNK999',
        mode: 'ranked',
        status: 'active',
        problemId: problem.id,
        durationSec: 900,
        startTime: new Date(Date.now() - 120000),
        endTime: new Date(Date.now() + 780000),
      })
      .returning();

    await db.insert(schema.matchPlayers).values([
      {
        matchId: match.id,
        userId: u1.id,
        slot: 0,
        bestTestsPassed: 5,
        totalTests: 5,
        lastVerdict: 'Accepted',
      },
      {
        matchId: match.id,
        userId: u2.id,
        slot: 1,
        bestTestsPassed: 2,
        totalTests: 5,
        lastVerdict: 'Wrong Answer',
      },
    ]);

    await db.insert(schema.submissions).values({
      userId: u1.id,
      matchId: match.id,
      problemId: problem.id,
      code: 'console.log("0 1");',
      language: 'javascript',
      mode: 'submit',
      verdict: 'Accepted',
      testsPassed: 5,
      totalTests: 5,
    });

    await completeMatch(match.id, {
      endReason: 'all_tests_passed',
      winnerId: u1.id,
      isDraw: false,
    });

    const [updatedU1] = await db.select().from(schema.users).where(eq(schema.users.id, u1.id));
    const [updatedU2] = await db.select().from(schema.users).where(eq(schema.users.id, u2.id));
    expect(updatedU1.rating).toBe(1216);
    expect(updatedU1.wins).toBe(1);
    expect(updatedU2.rating).toBe(1184);
    expect(updatedU2.losses).toBe(1);

    const lbRes = await request(app).get('/api/leaderboard?page=1&limit=10');
    expect(lbRes.status).toBe(200);
    expect(lbRes.body.users[0].name).toBe('Alpha');
    expect(lbRes.body.users[0].rating).toBe(1216);
    expect(lbRes.body.users[0].email).toBeUndefined();

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alpha@test.dev', password: 'Pass1234!' });
    const token = loginRes.body.token;

    const matchesRes = await request(app)
      .get(`/api/users/${u1.id}/matches`)
      .set('Authorization', `Bearer ${token}`);
    expect(matchesRes.status).toBe(200);
    expect(matchesRes.body.matches).toHaveLength(1);
    expect(matchesRes.body.matches[0].result).toBe('win');
    expect(matchesRes.body.matches[0].ratingDelta).toBe(16);

    const statsRes = await request(app)
      .get(`/api/users/${u1.id}/stats`)
      .set('Authorization', `Bearer ${token}`);
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.user.solvedCount).toBe(1);
    expect(statsRes.body.byDifficulty.find((d) => d.difficulty === 'Easy').solved).toBe(1);
    expect(statsRes.body.byTag.some((t) => t.tag === 'Arrays' && t.solved === 1)).toBe(true);
  });
});
