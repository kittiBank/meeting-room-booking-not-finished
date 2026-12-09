import { HttpStatus } from '@nestjs/common';
import { AppException } from '../common/errors/app.exception.js';
import { VALIDATION_MESSAGE } from '../common/pipes/validation-exception.factory.js';

export const BookingErrors = {
  invalidTimeRange: (): AppException =>
    new AppException(
      HttpStatus.BAD_REQUEST,
      'VALIDATION_ERROR',
      VALIDATION_MESSAGE,
      [{ field: 'endTime', message: 'เวลาสิ้นสุดต้องหลังเวลาเริ่ม' }],
    ),
  roomNotFound: (): AppException =>
    new AppException(
      HttpStatus.NOT_FOUND,
      'ROOM_NOT_FOUND',
      'ไม่พบห้องประชุมที่เลือก',
    ),
  conflict: (): AppException =>
    new AppException(
      HttpStatus.CONFLICT,
      'BOOKING_CONFLICT',
      'ห้องนี้ถูกจองแล้วในช่วงเวลาดังกล่าว',
    ),
  bookingNotFound: (): AppException =>
    new AppException(HttpStatus.NOT_FOUND, 'BOOKING_NOT_FOUND', 'ไม่พบการจอง'),
  invalidCancelCode: (): AppException =>
    new AppException(
      HttpStatus.FORBIDDEN,
      'INVALID_CANCEL_CODE',
      'รหัสยกเลิกไม่ถูกต้อง',
    ),
  alreadyCancelled: (): AppException =>
    new AppException(
      HttpStatus.CONFLICT,
      'BOOKING_ALREADY_CANCELLED',
      'การจองนี้ถูกยกเลิกไปแล้ว',
    ),
};
