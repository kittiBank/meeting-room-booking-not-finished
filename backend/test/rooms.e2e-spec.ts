import request from 'supertest';
import {
  TEST_ROOMS,
  TestContext,
  createTestApp,
  resetDb,
} from './helpers/test-app.js';

describe('Rooms (e2e)', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestApp();
  });

  beforeEach(async () => {
    await resetDb(ctx.prisma);
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('GET /api/rooms → 200 with all rooms ordered by id', async () => {
    const res = await request(ctx.app.getHttpServer()).get('/api/rooms');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: TEST_ROOMS });
  });
});
