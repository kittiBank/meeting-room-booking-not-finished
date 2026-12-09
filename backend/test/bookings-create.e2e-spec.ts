import request from 'supertest';
import { TestContext, createTestApp, resetDb } from './helpers/test-app.js';

const T = (hhmm: string): string => `2026-12-09T${hhmm}:00.000Z`;

describe('POST /api/bookings (e2e)', () => {
  let ctx: TestContext;

  const post = (body: Record<string, unknown>) =>
    request(ctx.app.getHttpServer()).post('/api/bookings').send(body);

  const book = (roomId: number, start: string, end: string) =>
    post({ roomId, bookerName: 'Bank', startTime: T(start), endTime: T(end) });

  beforeAll(async () => {
    ctx = await createTestApp();
  });

  beforeEach(async () => {
    await resetDb(ctx.prisma);
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('201 → returns booking + cancelCode in { data }', async () => {
    const res = await book(1, '02:00', '03:00');
    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      data: {
        id: expect.any(Number),
        roomId: 1,
        bookerName: 'Bank',
        startTime: T('02:00'),
        endTime: T('03:00'),
        status: 'ACTIVE',
        cancelledAt: null,
        createdAt: expect.any(String),
        cancelCode: expect.stringMatching(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/),
      },
    });
  });

  it('stores times as UTC even when sent with a +07:00 offset', async () => {
    const res = await post({
      roomId: 1,
      bookerName: 'Bank',
      startTime: '2026-12-09T09:00:00+07:00',
      endTime: '2026-12-09T10:00:00+07:00',
    });
    expect(res.status).toBe(201);
    expect(res.body.data.startTime).toBe(T('02:00'));
  });

  it('stores only a hash of the cancelCode', async () => {
    const res = await book(1, '02:00', '03:00');
    const row = await ctx.prisma.booking.findUniqueOrThrow({
      where: { id: res.body.data.id },
    });
    expect(row.cancelCodeHash).not.toContain(res.body.data.cancelCode);
  });

  describe('400 VALIDATION_ERROR', () => {
    it('missing fields → details per field', async () => {
      const res = await post({});
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('VALIDATION_ERROR');
      const fields = (res.body.details as { field: string }[]).map(
        (d) => d.field,
      );
      expect(new Set(fields)).toEqual(
        new Set(['roomId', 'bookerName', 'startTime', 'endTime']),
      );
    });

    it('bookerName longer than 100 chars', async () => {
      const res = await post({
        roomId: 1,
        bookerName: 'a'.repeat(101),
        startTime: T('02:00'),
        endTime: T('03:00'),
      });
      expect(res.status).toBe(400);
      expect(res.body.details[0].field).toBe('bookerName');
    });

    it('start == end', async () => {
      const res = await book(1, '02:00', '02:00');
      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({
        error: 'VALIDATION_ERROR',
        details: [{ field: 'endTime' }],
      });
    });

    it('start > end', async () => {
      const res = await book(1, '03:00', '02:00');
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('VALIDATION_ERROR');
    });
  });

  it('404 ROOM_NOT_FOUND for an unknown room', async () => {
    const res = await book(999, '02:00', '03:00');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      statusCode: 404,
      error: 'ROOM_NOT_FOUND',
      message: expect.any(String),
    });
  });

  describe('overlap — existing booking Room 1 02:00–04:00', () => {
    beforeEach(async () => {
      expect((await book(1, '02:00', '04:00')).status).toBe(201);
    });

    it.each([
      ['partial overlap at start', '01:00', '03:00'],
      ['partial overlap at end', '03:00', '05:00'],
      ['covers the whole range', '01:00', '05:00'],
      ['inside the range', '02:30', '03:30'],
      ['exact same range', '02:00', '04:00'],
    ])('409 BOOKING_CONFLICT: %s', async (_label, start, end) => {
      const res = await book(1, start, end);
      expect(res.status).toBe(409);
      expect(res.body).toEqual({
        statusCode: 409,
        error: 'BOOKING_CONFLICT',
        message: expect.any(String),
      });
    });

    it.each([
      ['back-to-back after', '04:00', '05:00'],
      ['back-to-back before', '01:00', '02:00'],
    ])('201: %s', async (_label, start, end) => {
      expect((await book(1, start, end)).status).toBe(201);
    });

    it('201: same time in a different room', async () => {
      expect((await book(2, '02:00', '04:00')).status).toBe(201);
    });

    it('201: a CANCELLED booking does not count as overlap', async () => {
      await ctx.prisma.booking.updateMany({
        data: { status: 'CANCELLED', cancelledAt: new Date() },
      });
      expect((await book(1, '02:00', '04:00')).status).toBe(201);
    });
  });

  // 10 rounds × 10 parallel requests: without the room row lock this reliably
  // lets several duplicates through (verified by removing FOR UPDATE).
  it('concurrent requests for the same slot → exactly one succeeds', async () => {
    for (let round = 0; round < 10; round++) {
      await resetDb(ctx.prisma);
      const results = await Promise.all(
        Array.from({ length: 10 }, () => book(1, '02:00', '03:00')),
      );
      const created = results.filter((r) => r.status === 201).length;
      const conflicts = results.filter((r) => r.status === 409).length;
      expect({ round, created, conflicts }).toEqual({
        round,
        created: 1,
        conflicts: 9,
      });
    }
  });
});
