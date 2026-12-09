import { Booking } from '../generated/prisma/client.js';
import { BookingResponse } from './booking.types.js';

/** Public shape — never exposes cancelCodeHash. */
export function toBookingResponse(booking: Booking): BookingResponse {
  return {
    id: booking.id,
    roomId: booking.roomId,
    bookerName: booking.bookerName,
    startTime: booking.startTime,
    endTime: booking.endTime,
    status: booking.status,
    cancelledAt: booking.cancelledAt,
    createdAt: booking.createdAt,
  };
}
