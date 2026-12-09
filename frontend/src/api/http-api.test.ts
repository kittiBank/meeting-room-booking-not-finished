import { describe, expect, it, vi } from 'vitest';
import { ApiError } from './api-error';
import { createHttpApi } from './http-api';

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('createHttpApi', () => {
  it('unwraps { data } and builds the bookings query string', async () => {
    const fetchFn = vi.fn<typeof fetch>(async () =>
      jsonResponse(200, { data: [] }),
    );
    const api = createHttpApi('/api', fetchFn);

    await expect(
      api.getBookings({ date: '2026-12-09', roomId: 2 }),
    ).resolves.toEqual([]);
    expect(fetchFn).toHaveBeenCalledWith(
      '/api/bookings?date=2026-12-09&roomId=2',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('POSTs JSON when creating a booking', async () => {
    const created = { id: 1, cancelCode: 'ABCD-EFGH' };
    const fetchFn = vi.fn<typeof fetch>(async () =>
      jsonResponse(201, { data: created }),
    );
    const api = createHttpApi('/api', fetchFn);
    const input = {
      roomId: 1,
      bookerName: 'Bank',
      startTime: '2026-12-09T02:00:00.000Z',
      endTime: '2026-12-09T03:00:00.000Z',
    };

    await expect(api.createBooking(input)).resolves.toEqual(created);
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe('/api/bookings');
    expect(init?.method).toBe('POST');
    expect(JSON.parse(String(init?.body))).toEqual(input);
  });

  it('throws ApiError built from the error body', async () => {
    const fetchFn = vi.fn<typeof fetch>(async () =>
      jsonResponse(400, {
        statusCode: 400,
        error: 'VALIDATION_ERROR',
        message: 'ข้อมูลไม่ถูกต้อง',
        details: [{ field: 'bookerName', message: 'ต้องกรอก' }],
      }),
    );
    const api = createHttpApi('/api', fetchFn);

    const error = await api.getRooms().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      details: [{ field: 'bookerName', message: 'ต้องกรอก' }],
    });
  });

  it('throws INTERNAL_ERROR when the error body is not JSON', async () => {
    const fetchFn = vi.fn<typeof fetch>(
      async () => new Response('Bad gateway', { status: 502 }),
    );
    const error = await createHttpApi('/api', fetchFn)
      .getRooms()
      .catch((e: unknown) => e);
    expect(error).toMatchObject({ statusCode: 502, code: 'INTERNAL_ERROR' });
  });

  it('throws NETWORK_ERROR when fetch rejects', async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => {
      throw new TypeError('Failed to fetch');
    });
    const error = await createHttpApi('/api', fetchFn)
      .getRooms()
      .catch((e: unknown) => e);
    expect(error).toMatchObject({ statusCode: 0, code: 'NETWORK_ERROR' });
  });
});
