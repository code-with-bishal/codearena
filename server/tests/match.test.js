import http from 'http';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { io as ioClient } from 'socket.io-client';
import app from '../dist/server/src/app.js';
import { getDb, schema } from '../dist/server/src/db/index.js';
import { ORIGINAL_PROBLEMS } from '../dist/server/src/seeds/seed.js';
import { initSocketServer } from '../dist/server/src/sockets/index.js';
import { clearAllTimers, completeMatch } from '../dist/server/src/services/matchManager.js';
import { matchmakingService } from '../dist/server/src/services/matchmakingService.js';
import { clearTestDb, startTestDb, stopTestDb } from './setup.js';

let httpServer;
let ioServer;
let baseUrl;

beforeAll(async () => {
  await startTestDb();
  httpServer = http.createServer(app);
  ioServer = initSocketServer(httpServer, { startMatchmakingLoop: false });
  await new Promise((resolve) => {
    httpServer.listen(0, () => {
      const { port } = httpServer.address();
      baseUrl = `http://localhost:${port}`;
      resolve();
    });
  });
});

beforeEach(async () => {
  await clearTestDb();
  clearAllTimers();
  await matchmakingService.stop();
});

afterAll(async () => {
  clearAllTimers();
  await matchmakingService.stop();
  ioServer.close();
  await new Promise((resolve) => httpServer.close(resolve));
  await stopTestDb();
});

async function createUsersAndTokens() {
  const db = getDb();
  const passwordHash = await bcrypt.hash('Pass1234!', 10);
  const [u1] = await db
    .insert(schema.users)
    .values({ name: 'Alice', email: 'a@test.dev', passwordHash, rating: 1200 })
    .returning();
  const [u2] = await db
    .insert(schema.users)
    .values({ name: 'Bob', email: 'b@test.dev', passwordHash, rating: 1320 })
    .returning();
  const [u3] = await db
    .insert(schema.users)
    .values({ name: 'Charlie', email: 'c@test.dev', passwordHash, rating: 1600 })
    .returning();

  const p0 = ORIGINAL_PROBLEMS[0];
  await db.insert(schema.problems).values({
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
  });

  const login = async (email) => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email, password: 'Pass1234!' });
    return res.body.token;
  };

  return {
    u1,
    u2,
    u3,
    t1: await login('a@test.dev'),
    t2: await login('b@test.dev'),
    t3: await login('c@test.dev'),
  };
}

function connectSocket(token) {
  return ioClient(baseUrl, {
    auth: { token },
    transports: ['websocket'],
    forceNew: true,
  });
}

describe('Phase 4: Rooms, Matchmaking & Real-Time Socket Duel Engine', () => {
  it('supports room creation, joining, idempotent re-entry, and rejects 3rd player', async () => {
    const { t1, t2, t3 } = await createUsersAndTokens();

    const createRes = await request(app)
      .post('/api/rooms')
      .set('Authorization', `Bearer ${t1}`)
      .send({ difficulty: 'Easy', durationSec: 600 });

    expect(createRes.status).toBe(201);
    const code = createRes.body.match.roomCode;
    expect(code).toHaveLength(6);

    const join2 = await request(app)
      .post(`/api/rooms/${code}/join`)
      .set('Authorization', `Bearer ${t2}`);
    expect(join2.status).toBe(200);
    expect(join2.body.match.players).toHaveLength(2);

    const rejoin = await request(app)
      .post(`/api/rooms/${code}/join`)
      .set('Authorization', `Bearer ${t2}`);
    expect(rejoin.status).toBe(200);

    const join3 = await request(app)
      .post(`/api/rooms/${code}/join`)
      .set('Authorization', `Bearer ${t3}`);
    expect(join3.status).toBe(400);
  });

  it('rejects unauthenticated sockets and runs full Socket.IO ready -> match:start -> submit -> match:end flow', async () => {
    const { t1, t2 } = await createUsersAndTokens();

    await expect(
      new Promise((resolve, reject) => {
        const bad = connectSocket('invalid-token');
        bad.on('connect_error', (err) => {
          bad.close();
          resolve(err.message);
        });
        bad.on('connect', () => {
          bad.close();
          reject(new Error('Should not connect'));
        });
      })
    ).resolves.toContain('Unauthorized');

    const createRes = await request(app)
      .post('/api/rooms')
      .set('Authorization', `Bearer ${t1}`)
      .send({ difficulty: 'Easy', durationSec: 600 });
    const roomCode = createRes.body.match.roomCode;
    await request(app)
      .post(`/api/rooms/${roomCode}/join`)
      .set('Authorization', `Bearer ${t2}`);

    const s1 = connectSocket(t1);
    const s2 = connectSocket(t2);

    await Promise.all([
      new Promise((res) => s1.on('connect', res)),
      new Promise((res) => s2.on('connect', res)),
    ]);

    await new Promise((res) => s1.emit('room:join', { roomCode }, res));
    await new Promise((res) => s2.emit('room:join', { roomCode }, res));

    const matchStartPromise = new Promise((res) => s2.once('match:start', res));
    await new Promise((res) => s1.emit('player:ready', { roomCode, ready: true }, res));
    await new Promise((res) => s2.emit('player:ready', { roomCode, ready: true }, res));

    const startPayload = await matchStartPromise;
    expect(startPayload.problem).toBeTruthy();
    expect(startPayload.problem.hiddenTests).toBeUndefined();
    expect(startPayload.startTime).toBeTruthy();
    expect(startPayload.endTime).toBeTruthy();

    const matchEndPromise = new Promise((res) => s2.once('match:end', res));
    const subUpdatePromise = new Promise((res) => s2.once('submission:update', res));

    const subRes = await request(app)
      .post('/api/submissions')
      .set('Authorization', `Bearer ${t1}`)
      .send({
        matchId: startPayload.match._id,
        language: 'python',
        code: '# MOCK_PASS_ALL\nprint("0 1")',
      });
    expect(subRes.status).toBe(200);
    expect(subRes.body.submission.verdict).toBe('Accepted');

    const updateEvt = await subUpdatePromise;
    expect(updateEvt.status).toBe('running');

    const endPayload = await matchEndPromise;
    expect(endPayload.match.status).toBe('completed');
    expect(endPayload.match.endReason).toBe('all_tests_passed');
    expect(endPayload.submissionsByPlayer).toBeTruthy();

    s1.close();
    s2.close();
  });

  it('prevents double completion on concurrent completeMatch calls and handles timeout tie-breaker', async () => {
    const { u1, u2 } = await createUsersAndTokens();
    const db = getDb();
    const [problem] = await db.select().from(schema.problems).limit(1);

    const [match] = await db
      .insert(schema.matches)
      .values({
        roomCode: 'TIE123',
        mode: 'ranked',
        status: 'active',
        problemId: problem.id,
        durationSec: 600,
        startTime: new Date(),
        endTime: new Date(Date.now() + 600000),
      })
      .returning();

    await db.insert(schema.matchPlayers).values([
      { matchId: match.id, userId: u1.id, slot: 0, bestTestsPassed: 3, totalTests: 5 },
      { matchId: match.id, userId: u2.id, slot: 1, bestTestsPassed: 3, totalTests: 5 },
    ]);

    const [resA, resB] = await Promise.all([
      completeMatch(match.id, { endReason: 'timeout' }),
      completeMatch(match.id, { endReason: 'timeout' }),
    ]);

    expect([Boolean(resA), Boolean(resB)].filter(Boolean)).toHaveLength(1);
    const [finalMatch] = await db
      .select()
      .from(schema.matches)
      .where(eq(schema.matches.id, match.id));
    expect(finalMatch.isDraw).toBe(true);
    expect(finalMatch.winnerId).toBeNull();
  });

  it('expands matchmaking Elo range over time and creates ranked match when in range', async () => {
    const { u1, u3 } = await createUsersAndTokens();
    const now = Date.now();

    await matchmakingService.enqueue({
      userId: u1.id,
      name: u1.name,
      rating: u1.rating,
      socketId: 'sock1',
      joinedAt: now,
    });
    await matchmakingService.enqueue({
      userId: u3.id,
      name: u3.name,
      rating: u3.rating,
      socketId: 'sock3',
      joinedAt: now,
    });

    const immediate = await matchmakingService.processQueue(now);
    expect(immediate).toHaveLength(0);
    expect(await matchmakingService.getQueueSize()).toBe(2);

    const later = await matchmakingService.processQueue(now + 30000);
    expect(later).toHaveLength(1);
    expect(later[0].mode).toBe('ranked');
    expect(await matchmakingService.getQueueSize()).toBe(0);
  });
});
