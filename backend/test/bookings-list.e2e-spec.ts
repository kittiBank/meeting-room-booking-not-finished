import request from 'supertest';
import { TestContext, createTestApp, resetDb } from './helpers/test-app.js';

/** Bangkok wall-clock → UTC Date */
const bkk = (iso: string): Date => new Date(`${iso}+07:00`);

describe('GET /api/bookings?date= (e2e)', () => {
  let ctx: TestContext;

  const list = (query: string) =>
    request(ctx.app.getHttpServer()).get(`/api/bookings?${query}`);

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDb(ctx.prisma);
    const rows = [
      // [label, roomId, start (BKK), end (BKK), status]
      [
        'prev-day-ends-at-midnight',
        3,
        '2026-12-08T23:00',
        '2026-12-09T00:00',
        'ACTIVE',
      ],
      [
        'crosses-midnight-into-day',
        1,
        '2026-12-08T23:30',
        '2026-12-09T00:30',
        'ACTIVE',
      ],
      ['room2-morning', 2, '2026-12-09T09:00', '2026-12-09T10:00', 'ACTIVE'],
      ['room1-morning', 1, '2026-12-09T08:00', '2026-12-09T09:00', 'ACTIVE'],
      ['late-night', 1, '2026-12-09T23:30', '2026-12-10T00:00', 'ACTIVE'],
      [
        'next-day-starts-at-midnight',
        1,
        '2026-12-10T00:00',
        '2026-12-10T01:00',
        'ACTIVE',
      ],
      ['cancelled', 1, '2026-12-09T12:00', '2026-12-09T13:00', 'CANCELLED'],
    ] as const;
    await ctx.prisma.booking.createMany({
      data: rows.map(([bookerName, roomId, start, end, status]) => ({
        bookerName,
        roomId,
        startTime: bkk(start),
        endTime: bkk(end),
        status,
        cancelledAt: status === 'CANCELLED' ? new Date() : null,
        cancelCodeHash: 'scrypt$00$00',
      })),
    });
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('200 → ACTIVE bookings overlapping the Bangkok day, sorted by startTime', async () => {
    const res = await list('date=2026-12-09');
    expect(res.status).toBe(200);
    expect(
      res.body.data.map((b: { bookerName: string }) => b.bookerName),
    ).toEqual([
      'crosses-midnight-into-day',
      'room1-morning',
      'room2-morning',
      'late-night',
    ]);
  });

  it('returns items in the public booking shape without cancelCode/hash', async () => {
    const res = await list('date=2026-12-09');
    for (const item of res.body.data as Record<string, unknown>[]) {
      expect(Object.keys(item).sort()).toEqual(
        [
          'bookerName',
          'cancelledAt',
          'createdAt',
          'endTime',
          'id',
          'roomId',
          'startTime',
          'status',
        ].sort(),
      );
      expect(item.status).toBe('ACTIVE');
    }
    expect(res.body.data[1].startTime).toBe('2026-12-09T01:00:00.000Z');
  });

  it('filters by roomId', async () => {
    const res = await list('date=2026-12-09&roomId=2');
    expect(res.status).toBe(200);
    expect(
      res.body.data.map((b: { bookerName: string }) => b.bookerName),
    ).toEqual(['room2-morning']);
  });

  it('returns an empty list for a day without bookings', async () => {
    const res = await list('date=2026-12-20');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: [] });
  });

  it.each([
    ['missing date', ''],
    ['bad date format', 'date=09-12-2026'],
    ['impossible date', 'date=2026-02-30'],
    ['bad roomId', 'date=2026-12-09&roomId=abc'],
  ])('400 VALIDATION_ERROR: %s', async (_label, query) => {
    const res = await list(query);
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      statusCode: 400,
      error: 'VALIDATION_ERROR',
      details: expect.any(Array),
    });
  });
});
