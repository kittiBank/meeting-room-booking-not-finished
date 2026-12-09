import { Injectable } from '@nestjs/common';
import { bangkokDayRange } from '../common/time/bangkok-day-range.js';
import { BookingStatus } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { BookingErrors } from './booking.errors.js';
import { toBookingResponse } from './booking.mapper.js';
import { BookingResponse, CreatedBookingResponse } from './booking.types.js';
import {
  generateCancelCode,
  hashCancelCode,
  verifyCancelCode,
} from './cancel-code.js';
import { CancelBookingDto } from './dto/cancel-booking.dto.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { ListBookingsQueryDto } from './dto/list-bookings.query.js';

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateBookingDto): Promise<CreatedBookingResponse> {
    const startTime = new Date(dto.startTime);
    const endTime = new Date(dto.endTime);
    if (startTime >= endTime) throw BookingErrors.invalidTimeRange();

    const cancelCode = generateCancelCode();
    const cancelCodeHash = await hashCancelCode(cancelCode);

    const booking = await this.prisma.$transaction(async (tx) => {
      // Lock the room row: concurrent bookings for the same room run one at a
      // time, so the overlap check below can't race with another insert.
      const rooms = await tx.$queryRaw<{ id: number }[]>`
        SELECT id FROM rooms WHERE id = ${dto.roomId} FOR UPDATE`;
      if (rooms.length === 0) throw BookingErrors.roomNotFound();

      const conflict = await tx.booking.findFirst({
        where: {
          roomId: dto.roomId,
          status: BookingStatus.ACTIVE,
          startTime: { lt: endTime },
          endTime: { gt: startTime },
        },
        select: { id: true },
      });
      if (conflict) throw BookingErrors.conflict();

      return tx.booking.create({
        data: {
          roomId: dto.roomId,
          bookerName: dto.bookerName,
          startTime,
          endTime,
          cancelCodeHash,
        },
      });
    });

    return { ...toBookingResponse(booking), cancelCode };
  }
  /** ACTIVE bookings that overlap the given Bangkok day, sorted by startTime. */
  async findByDate(query: ListBookingsQueryDto): Promise<BookingResponse[]> {
    const day = bangkokDayRange(query.date);
    const bookings = await this.prisma.booking.findMany({
      where: {
        ...(query.roomId !== undefined && { roomId: query.roomId }),
        status: BookingStatus.ACTIVE,
        startTime: { lt: day.end },
        endTime: { gt: day.start },
      },
      orderBy: [{ startTime: 'asc' }, { id: 'asc' }],
    });
    return bookings.map(toBookingResponse);
  }
  /**
   * Soft-deletes a booking when the cancelCode matches.
   * The code is checked before the status, so without the code nobody learns
   * whether a booking was already cancelled.
   */
  async cancel(id: number, dto: CancelBookingDto): Promise<BookingResponse> {
    const booking = await this.prisma.booking.findUnique({ where: { id } });
    if (!booking) throw BookingErrors.bookingNotFound();

    const codeOk = await verifyCancelCode(
      dto.cancelCode,
      booking.cancelCodeHash,
    );
    if (!codeOk) throw BookingErrors.invalidCancelCode();
    if (booking.status === BookingStatus.CANCELLED) {
      throw BookingErrors.alreadyCancelled();
    }

    const cancelledAt = new Date();
    // Conditional update: a concurrent cancel that got there first → count 0
    const { count } = await this.prisma.booking.updateMany({
      where: { id, status: BookingStatus.ACTIVE },
      data: { status: BookingStatus.CANCELLED, cancelledAt },
    });
    if (count === 0) throw BookingErrors.alreadyCancelled();

    return toBookingResponse({
      ...booking,
      status: BookingStatus.CANCELLED,
      cancelledAt,
    });
  }
}
