/** Shapes from docs/api-spec.md — times are ISO 8601 UTC strings. */
export interface Room {
  id: number;
  name: string;
  capacity: number | null;
}

export type BookingStatus = 'ACTIVE' | 'CANCELLED';

export interface Booking {
  id: number;
  roomId: number;
  bookerName: string;
  startTime: string;
  endTime: string;
  status: BookingStatus;
  cancelledAt: string | null;
  createdAt: string;
}

/** Only returned by POST /bookings — shown to the user once. */
export interface CreatedBooking extends Booking {
  cancelCode: string;
}

export interface CreateBookingInput {
  roomId: number;
  bookerName: string;
  startTime: string;
  endTime: string;
}

export interface BookingQuery {
  /** YYYY-MM-DD, interpreted as a Bangkok calendar day */
  date: string;
  roomId?: number;
}

export interface ApiErrorDetail {
  field: string;
  message: string;
}

export interface ApiErrorBody {
  statusCode: number;
  error: string;
  message: string;
  details?: ApiErrorDetail[];
}
