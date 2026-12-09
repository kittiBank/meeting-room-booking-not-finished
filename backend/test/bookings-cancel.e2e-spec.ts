import request from 'supertest';
import { TestContext, createTestApp, resetDb } from './helpers/test-app.js';

const SLOT = {
  roomId: 1,
  bookerName: 'Bank',
  startTime: '2026-12-09T02:00:00.000Z',
  endTime: '2026-12-09T03:00:00.000Z',
};

describe('POST /api/bookings/:id/cancel (e2e)', () => {
  let ctx: TestContext;
  let bookingId: number;
  let cancelCode: string;

  const server = () => ctx.app.getHttpServer();
  const cancel = (id: number | string, body: Record<string, unknown>) =>
    request(server()).post(`/api/bookings/${id}/cancel`).send(body);

  beforeAll(async () => {
    ctx = await createTestApp();
  });

  beforeEach(async () => {
    await resetDb(ctx.prisma);
    const res = await request(server()).post('/api/bookings').send(SLOT);
    bookingId = res.body.data.id;
    cancelCode = res.body.data.cancelCode;
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('200 → returns the booking with status CANCELLED and cancelledAt', async () => {
    const res = await cancel(bookingId, { cancelCode });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      data: {
        id: bookingId,
        roomId: 1,
        bookerName: 'Bank',
        startTime: SLOT.startTime,
        endTime: SLOT.endTime,
        status: 'CANCELLED',
        cancelledAt: expect.any(String),
        createdAt: expect.any(String),
      },
    });
  });

  it('accepts the code case-insensitively', async () => {
    const res = await cancel(bookingId, {
      cancelCode: cancelCode.toLowerCase(),
    });
    expect(res.status).toBe(200);
  });

  it('soft-deletes: row stays in DB as CANCELLED', async () => {
    await cancel(bookingId, { cancelCode });
    const row = await ctx.prisma.booking.findUnique({
      where: { id: bookingId },
    });
    expect(row).toMatchObject({ status: 'CANCELLED' });
    expect(row?.cancelledAt).toBeInstanceOf(Date);
  });

  it('403 INVALID_CANCEL_CODE for a wrong code — booking stays ACTIVE', async () => {
    const res = await cancel(bookingId, { cancelCode: 'WRNG-CODE' });
    expect(res.status).toBe(403);
    expect(res.body).toEqual({
      statusCode: 403,
      error: 'INVALID_CANCEL_CODE',
      message: expect.any(String),
    });
    const row = await ctx.prisma.booking.findUnique({
      where: { id: bookingId },
    });
    expect(row?.status).toBe('ACTIVE');
  });

  it('409 BOOKING_ALREADY_CANCELLED when cancelling twice', async () => {
    await cancel(bookingId, { cancelCode });
    const res = await cancel(bookingId, { cancelCode });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe('BOOKING_ALREADY_CANCELLED');
  });

  it('404 BOOKING_NOT_FOUND for an unknown id', async () => {
    const res = await cancel(99999, { cancelCode });
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('BOOKING_NOT_FOUND');
  });

  it.each([
    ['missing cancelCode', 'self', {}],
    ['non-numeric id', 'abc', { cancelCode: 'K7Q2-M9XA' }],
  ])('400 VALIDATION_ERROR: %s', async (_label, id, body) => {
    const res = await cancel(id === 'self' ? bookingId : id, body);
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      error: 'VALIDATION_ERROR',
      details: expect.any(Array),
    });
  });

  it('after cancel: disappears from the list and the slot can be booked again', async () => {
    await cancel(bookingId, { cancelCode });

    const list = await request(server()).get('/api/bookings?date=2026-12-09');
    expect(list.body).toEqual({ data: [] });

    const rebook = await request(server()).post('/api/bookings').send(SLOT);
    expect(rebook.status).toBe(201);
  });
});
