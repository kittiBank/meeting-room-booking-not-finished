import { bangkokToUtcIso, todayInBangkok } from '../../lib/date';
import type { MockBookingRecord, MockSeed } from './mock-api';

/** Every seeded booking can be cancelled with this code. */
export const DEMO_CANCEL_CODE = 'DEMO-1234';

const ROOMS = [
  { id: 1, name: 'Room A', capacity: 4 },
  { id: 2, name: 'Room B', capacity: 6 },
  { id: 3, name: 'Room C', capacity: 8 },
  { id: 4, name: 'Board Room', capacity: 12 },
  { id: 5, name: 'Training Room', capacity: 20 },
];

export function createDemoSeed(today = todayInBangkok()): MockSeed {
  const entries: Array<[number, string, string, string]> = [
    [1, 'สมชาย', '09:00', '10:00'],
    [1, 'Bank', '10:00', '11:30'],
    [2, 'Fon', '09:30', '10:30'],
    [4, 'ประชุมผู้บริหาร', '13:00', '15:00'],
    [5, 'Onboarding', '14:00', '17:00'],
  ];
  const bookings: MockBookingRecord[] = entries.map(
    ([roomId, bookerName, start, end], index) => ({
      id: index + 1,
      roomId,
      bookerName,
      startTime: bangkokToUtcIso(today, start),
      endTime: bangkokToUtcIso(today, end),
      status: 'ACTIVE',
      cancelledAt: null,
      createdAt: new Date().toISOString(),
      cancelCode: DEMO_CANCEL_CODE,
    }),
  );
  return { rooms: ROOMS, bookings };
}
