import { ApiError } from './api-error';
import type { BookingApi } from './booking-api';
import type {
  Booking,
  BookingQuery,
  CreateBookingInput,
  CreatedBooking,
  Room,
} from './types';

type FetchFn = typeof fetch;

export function createHttpApi(
  baseUrl: string,
  fetchFn: FetchFn = (...args) => fetch(...args),
): BookingApi {
  async function request<T>(
    path: string,
    method: 'GET' | 'POST',
    body?: unknown,
  ): Promise<T> {
    let response: Response;
    try {
      response = await fetchFn(`${baseUrl}${path}`, {
        method,
        headers:
          body === undefined
            ? undefined
            : { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw ApiError.network();
    }

    const json: unknown = await response.json().catch(() => null);
    if (!response.ok) throw ApiError.fromResponse(response.status, json);
    if (!isDataEnvelope(json)) {
      throw ApiError.fromResponse(response.status, null);
    }
    return json.data as T;
  }

  return {
    getRooms: () => request<Room[]>('/rooms', 'GET'),
    getBookings: ({ date, roomId }: BookingQuery) => {
      const params = new URLSearchParams({ date });
      if (roomId !== undefined) params.set('roomId', String(roomId));
      return request<Booking[]>(`/bookings?${params.toString()}`, 'GET');
    },
    createBooking: (input: CreateBookingInput) =>
      request<CreatedBooking>('/bookings', 'POST', input),
    cancelBooking: (id: number, cancelCode: string) =>
      request<Booking>(`/bookings/${id}/cancel`, 'POST', { cancelCode }),
  };
}

function isDataEnvelope(json: unknown): json is { data: unknown } {
  return typeof json === 'object' && json !== null && 'data' in json;
}
