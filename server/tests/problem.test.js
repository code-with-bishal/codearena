import { eq } from 'drizzle-orm';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../dist/server/src/app.js';
import { getDb, schema } from '../dist/server/src/db/index.js';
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

async function createTokens() {
  const db = getDb();
  const passwordHash = await bcrypt.hash('Pass1234!', 10);
  await db.insert(schema.users).values([
    {
      name: 'Admin User',
      email: 'admin@test.dev',
      passwordHash,
      role: 'admin',
    },
    {
      name: 'Normal User',
      email: 'user@test.dev',
      passwordHash,
      role: 'user',
    },
  ]);

  const adminLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@test.dev', password: 'Pass1234!' });
  const userLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'user@test.dev', password: 'Pass1234!' });

  return {
    adminToken: adminLogin.body.token,
    userToken: userLogin.body.token,
  };
}

const samplePayload = {
  title: 'Sum Two Numbers',
  statement: 'Read two integers and print their sum.',
  constraints: '1 <= a, b <= 10^9',
  difficulty: 'Easy',
  tags: ['Arrays'],
  starterCode: {
    javascript: 'console.log(0);',
  },
  sampleTests: [{ input: '2 3', expectedOutput: '5', explanation: '2+3=5' }],
  hiddenTests: [{ input: '10 20', expectedOutput: '30' }],
};

describe('Phase 2: Problem CRUD & Admin Guards', () => {
  it('blocks non-admin users from creating, updating, deleting, or reading admin problem details', async () => {
    const { adminToken, userToken } = await createTokens();

    const createForbidden = await request(app)
      .post('/api/problems')
      .set('Authorization', `Bearer ${userToken}`)
      .send(samplePayload);
    expect(createForbidden.status).toBe(403);

    const created = await request(app)
      .post('/api/problems')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(samplePayload);
    expect(created.status).toBe(201);
    expect(created.body.problem.hiddenTests).toBeUndefined();

    const id = created.body.problem._id;

    const adminDetailForbidden = await request(app)
      .get(`/api/admin/problems/${id}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(adminDetailForbidden.status).toBe(403);

    const listRes = await request(app)
      .get('/api/problems')
      .set('Authorization', `Bearer ${userToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.problems).toHaveLength(1);
    expect(listRes.body.problems[0].hiddenTests).toBeUndefined();

    const adminDetail = await request(app)
      .get(`/api/admin/problems/${id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminDetail.status).toBe(200);
    expect(adminDetail.body.problem.hiddenTests).toHaveLength(1);
    expect(adminDetail.body.problem.hiddenTests[0].expectedOutput).toBe('30');
  });

  it('allows admin to update and soft-delete a problem', async () => {
    const { adminToken, userToken } = await createTokens();
    const created = await request(app)
      .post('/api/problems')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(samplePayload);
    const id = created.body.problem._id;

    const updated = await request(app)
      .put(`/api/problems/${id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ difficulty: 'Medium' });
    expect(updated.status).toBe(200);
    expect(updated.body.problem.difficulty).toBe('Medium');

    const delRes = await request(app)
      .delete(`/api/problems/${id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delRes.status).toBe(200);

    const listAfterDelete = await request(app)
      .get('/api/problems')
      .set('Authorization', `Bearer ${userToken}`);
    expect(listAfterDelete.body.problems).toHaveLength(0);

    const db = getDb();
    const [dbProblem] = await db
      .select()
      .from(schema.problems)
      .where(eq(schema.problems.id, id))
      .limit(1);
    expect(dbProblem.isActive).toBe(false);
  });
});
