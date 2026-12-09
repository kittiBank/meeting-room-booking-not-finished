import { describe, expect, it } from 'vitest';
import { ApiError } from '../api/api-error';
import { GENERIC_ERROR_MESSAGE, getErrorMessage } from './error-messages';

describe('getErrorMessage', () => {
  it.each([
    ['BOOKING_CONFLICT', 409, 'ห้องนี้ถูกจองแล้วในช่วงเวลาดังกล่าว'],
    ['INVALID_CANCEL_CODE', 403, 'รหัสยกเลิกไม่ถูกต้อง'],
    ['BOOKING_ALREADY_CANCELLED', 409, 'การจองนี้ถูกยกเลิกไปแล้ว'],
  ])('maps %s to a Thai message', (code, status, expected) => {
    expect(getErrorMessage(new ApiError(status, code, 'server msg'))).toBe(
      expected,
    );
  });

  it.each([
    ['ROOM_NOT_FOUND', 404],
    ['BOOKING_NOT_FOUND', 404],
    ['INTERNAL_ERROR', 500],
    ['NETWORK_ERROR', 0],
  ])('falls back to a generic message for %s', (code, status) => {
    expect(getErrorMessage(new ApiError(status, code, 'x'))).toBe(
      GENERIC_ERROR_MESSAGE,
    );
  });

  it('uses the server message for VALIDATION_ERROR', () => {
    expect(
      getErrorMessage(new ApiError(400, 'VALIDATION_ERROR', 'ข้อมูลไม่ถูกต้อง')),
    ).toBe('ข้อมูลไม่ถูกต้อง');
  });

  it('handles non-ApiError values', () => {
    expect(getErrorMessage(new Error('boom'))).toBe(GENERIC_ERROR_MESSAGE);
  });
});
