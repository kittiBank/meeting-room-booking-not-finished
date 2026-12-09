import type {
  Booking,
  BookingQuery,
  CreateBookingInput,
  CreatedBooking,
  Room,
} from './types';

/** Contract shared by the HTTP client and the in-memory mock. */
export interface BookingApi {
  getRooms(): Promise<Room[]>;
  getBookings(query: BookingQuery): Promise<Booking[]>;
  createBooking(input: CreateBookingInput): Promise<CreatedBooking>;
  cancelBooking(id: number, cancelCode: string): Promise<Booking>;
}
