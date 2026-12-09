import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { parseIdPipe } from '../common/pipes/parse-id.pipe.js';
import { BookingResponse, CreatedBookingResponse } from './booking.types.js';
import { BookingsService } from './bookings.service.js';
import { CancelBookingDto } from './dto/cancel-booking.dto.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { ListBookingsQueryDto } from './dto/list-bookings.query.js';

@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get()
  findByDate(@Query() query: ListBookingsQueryDto): Promise<BookingResponse[]> {
    return this.bookingsService.findByDate(query);
  }

  @Post()
  create(@Body() dto: CreateBookingDto): Promise<CreatedBookingResponse> {
    return this.bookingsService.create(dto);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  cancel(
    @Param('id', parseIdPipe()) id: number,
    @Body() dto: CancelBookingDto,
  ): Promise<BookingResponse> {
    return this.bookingsService.cancel(id, dto);
  }
}
