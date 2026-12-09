import { beforeEach, describe, expect, it } from 'vitest';
import type { BookingApi } from '../booking-api';
import { createMockApi } from './mock-api';

const ROOMS = [
  { id: 1, name: 'Room A', capacity: 4 },
  { id: 2, name: 'Room B', capacity: 6 },
];

// 2026-12-09 09:00–10:00 Bangkok = 02:00–03:00Z
const at = (hhmm: string, date = '2026-12-09') =>
  new Date(`${date}T${hhmm}:00.000+07:00`).toISOString();

describe('createMockApi', () => {
  let api: BookingApi;

  beforeEach(async () => {
    api = createMockApi({ seed: { rooms: ROOMS, bookings: [] }, delayMs: 0 });
    await api.createBooking({
      roomId: 1,
      bookerName: 'Existing',
      startTime: at('09:00'),
      endTime: at('10:00'),
    });
  });

  it('returns seeded rooms', async () => {
    await expect(api.getRooms()).resolves.toEqual(ROOMS);
  });

  it('creates a booking with a one-time cancelCode', async () => {
    const created = await api.createBooking({
      roomId: 1,
      bookerName: 'Bank',
      startTime: at('13:00'),
      endTime: at('14:00'),
    });
    expect(created).toMatchObject({ status: 'ACTIVE', cancelledAt: null });
    expect(created.cancelCode).toMatch(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/);

    const list = await api.getBookings({ date: '2026-12-09' });
    expect(list.every((b) => !('cancelCode' in b))).toBe(true);
  });

  describe('overlap (same room)', () => {
    it.each([
      ['partial overlap at start', '08:30', '09:30'],
      ['partial overlap at end', '09:30', '10:30'],
      ['covers the whole range', '08:00', '11:00'],
      ['inside the range', '09:15', '09:45'],
      ['exact same range', '09:00', '10:00'],
    ])('rejects %s with 409 BOOKING_CONFLICT', async (_, start, end) => {
      await expect(
        api.createBooking({
          roomId: 1,
          bookerName: 'X',
          startTime: at(start),
          endTime: at(end),
        }),
      ).rejects.toMatchObject({ statusCode: 409, code: 'BOOKING_CONFLICT' });
    });

    it.each([
      ['ending exactly at start', '08:00', '09:00'],
      ['starting exactly at end', '10:00', '11:00'],
    ])('allows adjacent booking %s', async (_, start, end) => {
      await expect(
        api.createBooking({
          roomId: 1,
          bookerName: 'X',
          startTime: at(start),
          endTime: at(end),
        }),
      ).resolves.toMatchObject({ roomId: 1 });
    });

    it('allows the same time in a different room', async () => {
      await expect(
        api.createBooking({
          roomId: 2,
          bookerName: 'X',
          startTime: at('09:00'),
          endTime: at('10:00'),
        }),
      ).resolves.toMatchObject({ roomId: 2 });
    });
  });

  it('validates input with 400 VALIDATION_ERROR + details', async () => {
    const error = await api
      .createBooking({
        roomId: 1,
        bookerName: '',
        startTime: at('10:00'),
        endTime: at('09:00'),
      })
      .catch((e: unknown) => e);
    expect(error).toMatchObject({ statusCode: 400, code: 'VALIDATION_ERROR' });
    expect(error).toHaveProperty('details', [
      expect.objectContaining({ field: 'bookerName' }),
      expect.objectContaining({ field: 'endTime' }),
    ]);
  });

  it('rejects unknown room with 404 ROOM_NOT_FOUND', async () => {
    await expect(
      api.createBooking({
        roomId: 99,
        bookerName: 'X',
        startTime: at('09:00'),
        endTime: at('10:00'),
      }),
    ).rejects.toMatchObject({ statusCode: 404, code: 'ROOM_NOT_FOUND' });
  });

  describe('getBookings', () => {
    it('returns bookings of the Bangkok day sorted by startTime, filterable by room', async () => {
      await api.createBooking({
        roomId: 2,
        bookerName: 'Early',
        startTime: at('07:00'),
        endTime: at('08:00'),
      });
      await api.createBooking({
        roomId: 2,
        bookerName: 'Next day',
        startTime: at('09:00', '2026-12-10'),
        endTime: at('10:00', '2026-12-10'),
      });

      const all = await api.getBookings({ date: '2026-12-09' });
      expect(all.map((b) => b.bookerName)).toEqual(['Early', 'Existing']);

      const room2 = await api.getBookings({ date: '2026-12-09', roomId: 2 });
      expect(room2.map((b) => b.bookerName)).toEqual(['Early']);
    });
  });

  describe('cancelBooking', () => {
    it('cancels with the right code, hides it from the list and frees the slot', async () => {
      const created = await api.createBooking({
        roomId: 2,
        bookerName: 'Bank',
        startTime: at('13:00'),
        endTime: at('14:00'),
      });

      const cancelled = await api.cancelBooking(created.id, created.cancelCode);
      expect(cancelled.status).toBe('CANCELLED');
      expect(cancelled.cancelledAt).not.toBeNull();

      const list = await api.getBookings({ date: '2026-12-09', roomId: 2 });
      expect(list).toHaveLength(0);

      await expect(
        api.createBooking({
          roomId: 2,
          bookerName: 'Again',
          startTime: at('13:00'),
          endTime: at('14:00'),
        }),
      ).resolves.toMatchObject({ bookerName: 'Again' });
    });

    it('rejects a wrong code with 403 INVALID_CANCEL_CODE', async () => {
      const [booking] = await api.getBookings({ date: '2026-12-09' });
      await expect(
        api.cancelBooking(booking.id, 'WRONG-CODE'),
      ).rejects.toMatchObject({
        statusCode: 403,
        code: 'INVALID_CANCEL_CODE',
      });
    });

    it('rejects cancelling twice with 409 BOOKING_ALREADY_CANCELLED', async () => {
      const created = await api.createBooking({
        roomId: 2,
        bookerName: 'Bank',
        startTime: at('13:00'),
        endTime: at('14:00'),
      });
      await api.cancelBooking(created.id, created.cancelCode);
      await expect(
        api.cancelBooking(created.id, created.cancelCode),
      ).rejects.toMatchObject({
        statusCode: 409,
        code: 'BOOKING_ALREADY_CANCELLED',
      });
    });

    it('rejects unknown id with 404 BOOKING_NOT_FOUND', async () => {
      await expect(api.cancelBooking(999, 'XXXX-XXXX')).rejects.toMatchObject({
        statusCode: 404,
        code: 'BOOKING_NOT_FOUND',
      });
    });
  });
});
