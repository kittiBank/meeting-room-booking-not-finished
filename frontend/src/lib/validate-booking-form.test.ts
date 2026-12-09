import { describe, expect, it } from 'vitest';
import {
  type BookingFormValues,
  validateBookingForm,
} from './validate-booking-form';

const valid: BookingFormValues = {
  roomId: '1',
  bookerName: 'Bank',
  date: '2026-12-09',
  startTime: '09:00',
  endTime: '10:00',
};

describe('validateBookingForm', () => {
  it('returns no errors for valid input', () => {
    expect(validateBookingForm(valid)).toEqual({});
  });

  it('requires every field', () => {
    const errors = validateBookingForm({
      roomId: '',
      bookerName: '   ',
      date: '',
      startTime: '',
      endTime: '',
    });
    expect(Object.keys(errors).sort()).toEqual(
      ['bookerName', 'date', 'endTime', 'roomId', 'startTime'].sort(),
    );
  });

  it('limits bookerName to 100 characters', () => {
    expect(
      validateBookingForm({ ...valid, bookerName: 'a'.repeat(100) }),
    ).toEqual({});
    expect(
      validateBookingForm({ ...valid, bookerName: 'a'.repeat(101) }).bookerName,
    ).toBeDefined();
  });

  it('requires start < end', () => {
    expect(
      validateBookingForm({ ...valid, startTime: '10:00', endTime: '10:00' })
        .endTime,
    ).toBeDefined();
    expect(
      validateBookingForm({ ...valid, startTime: '11:00', endTime: '10:00' })
        .endTime,
    ).toBeDefined();
  });
});
