import type { Booking, Room } from '../api/types';

export const ROOMS: Room[] = [
  { id: 1, name: 'Room A', capacity: 4 },
  { id: 2, name: 'Room B', capacity: 6 },
];

/** Bangkok wall-clock → UTC ISO */
export const at = (hhmm: string, date = '2026-12-09'): string =>
  new Date(`${date}T${hhmm}:00.000+07:00`).toISOString();

export function makeBooking(overrides: Partial<Booking> = {}): Booking {
  return {
    id: 1,
    roomId: 1,
    bookerName: 'Bank',
    startTime: at('09:00'),
    endTime: at('10:00'),
    status: 'ACTIVE',
    cancelledAt: null,
    createdAt: at('08:00'),
    ...overrides,
  };
}
