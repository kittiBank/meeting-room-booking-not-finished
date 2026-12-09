import { bangkokDayRange } from '../../lib/date';
import { ApiError, ERROR_CODES } from '../api-error';
import type { BookingApi } from '../booking-api';
import type {
  ApiErrorDetail,
  Booking,
  BookingQuery,
  CreateBookingInput,
  CreatedBooking,
  Room,
} from '../types';

/** Mock keeps the plain code (BE stores a hash) — never exposed via getBookings. */
export interface MockBookingRecord extends Booking {
  cancelCode: string;
}

export interface MockSeed {
  rooms: Room[];
  bookings: MockBookingRecord[];
}

export interface MockApiOptions {
  seed: MockSeed;
  /** Simulated network latency */
  delayMs?: number;
}

/**
 * In-memory implementation of the API contract (docs/api-spec.md),
 * including BE rules: validation, overlap (409), cancel code (403), soft delete.
 */
export function createMockApi({
  seed,
  delayMs = 300,
}: MockApiOptions): BookingApi {
  const rooms = structuredClone(seed.rooms);
  const bookings = structuredClone(seed.bookings);
  let nextId = Math.max(0, ...bookings.map((b) => b.id)) + 1;

  const respond = async <T>(produce: () => T): Promise<T> => {
    if (delayMs > 0) await new Promise((r) => setTimeout(r, delayMs));
    return structuredClone(produce());
  };

  return {
    getRooms: () => respond(() => rooms),

    getBookings: ({ date, roomId }: BookingQuery) =>
      respond(() => {
        const { start, end } = bangkokDayRange(date);
        return bookings
          .filter(
            (b) =>
              b.status === 'ACTIVE' &&
              (roomId === undefined || b.roomId === roomId) &&
              b.startTime < end &&
              b.endTime > start,
          )
          .sort((a, b) => a.startTime.localeCompare(b.startTime))
          .map(toPublic);
      }),

    createBooking: (input: CreateBookingInput) =>
      respond((): CreatedBooking => {
        assertValid(input);
        if (!rooms.some((r) => r.id === input.roomId)) {
          throw new ApiError(404, ERROR_CODES.ROOM_NOT_FOUND, 'ไม่พบห้องประชุม');
        }
        const startTime = new Date(input.startTime).toISOString();
        const endTime = new Date(input.endTime).toISOString();
        const conflict = bookings.some(
          (b) =>
            b.status === 'ACTIVE' &&
            b.roomId === input.roomId &&
            startTime < b.endTime &&
            endTime > b.startTime,
        );
        if (conflict) {
          throw new ApiError(
            409,
            ERROR_CODES.BOOKING_CONFLICT,
            'ห้องนี้ถูกจองแล้วในช่วงเวลาดังกล่าว',
          );
        }
        const record: MockBookingRecord = {
          id: nextId++,
          roomId: input.roomId,
          bookerName: input.bookerName.trim(),
          startTime,
          endTime,
          status: 'ACTIVE',
          cancelledAt: null,
          createdAt: new Date().toISOString(),
          cancelCode: generateCancelCode(),
        };
        bookings.push(record);
        return record;
      }),

    cancelBooking: (id: number, cancelCode: string) =>
      respond(() => {
        const record = bookings.find((b) => b.id === id);
        if (!record) {
          throw new ApiError(404, ERROR_CODES.BOOKING_NOT_FOUND, 'ไม่พบการจอง');
        }
        if (record.status === 'CANCELLED') {
          throw new ApiError(
            409,
            ERROR_CODES.BOOKING_ALREADY_CANCELLED,
            'การจองนี้ถูกยกเลิกไปแล้ว',
          );
        }
        if (record.cancelCode !== cancelCode) {
          throw new ApiError(
            403,
            ERROR_CODES.INVALID_CANCEL_CODE,
            'รหัสยกเลิกไม่ถูกต้อง',
          );
        }
        record.status = 'CANCELLED';
        record.cancelledAt = new Date().toISOString();
        return toPublic(record);
      }),
  };
}

function toPublic({
  cancelCode: _omit,
  ...booking
}: MockBookingRecord): Booking {
  return booking;
}

function assertValid(input: CreateBookingInput): void {
  const details: ApiErrorDetail[] = [];
  const name = input.bookerName.trim();
  if (name.length < 1 || name.length > 100) {
    details.push({ field: 'bookerName', message: 'ชื่อผู้จองต้องมี 1–100 ตัวอักษร' });
  }
  const start = Date.parse(input.startTime);
  const end = Date.parse(input.endTime);
  if (Number.isNaN(start)) {
    details.push({ field: 'startTime', message: 'รูปแบบเวลาเริ่มไม่ถูกต้อง' });
  }
  if (Number.isNaN(end)) {
    details.push({ field: 'endTime', message: 'รูปแบบเวลาสิ้นสุดไม่ถูกต้อง' });
  } else if (!Number.isNaN(start) && start >= end) {
    details.push({ field: 'endTime', message: 'เวลาเริ่มต้องน้อยกว่าเวลาสิ้นสุด' });
  }
  if (details.length > 0) {
    throw new ApiError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'ข้อมูลไม่ถูกต้อง',
      details,
    );
  }
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateCancelCode(): string {
  const chars = Array.from(crypto.getRandomValues(new Uint32Array(8)), (n) =>
    CODE_ALPHABET.charAt(n % CODE_ALPHABET.length),
  ).join('');
  return `${chars.slice(0, 4)}-${chars.slice(4)}`;
}
