import { BookingStatus } from '../generated/prisma/enums.js';

export interface BookingResponse {
  id: number;
  roomId: number;
  bookerName: string;
  startTime: Date;
  endTime: Date;
  status: BookingStatus;
  cancelledAt: Date | null;
  createdAt: Date;
}

/** Only POST /bookings returns the plain cancelCode — once. */
export interface CreatedBookingResponse extends BookingResponse {
  cancelCode: string;
}
