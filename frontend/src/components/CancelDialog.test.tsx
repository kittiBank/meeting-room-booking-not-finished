import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/api-error';
import { createMockApi } from '../api/mock/mock-api';
import { ROOMS, makeBooking } from '../test/fixtures';
import { renderWithApi } from '../test/render';
import { CancelDialog } from './CancelDialog';

function setup() {
  const api = createMockApi({
    seed: { rooms: ROOMS, bookings: [] },
    delayMs: 0,
  });
  const onClose = vi.fn();
  const onCancelled = vi.fn();
  const booking = makeBooking({ id: 5 });
  const user = userEvent.setup();
  renderWithApi(
    <CancelDialog
      booking={booking}
      roomName="Room A"
      onClose={onClose}
      onCancelled={onCancelled}
    />,
    api,
  );
  return { api, onClose, onCancelled, user };
}

describe('CancelDialog', () => {
  it('requires a cancel code', async () => {
    const { api, user } = setup();
    const spy = vi.spyOn(api, 'cancelBooking');
    await user.click(screen.getByRole('button', { name: 'ยืนยันยกเลิก' }));
    expect(screen.getByText('กรุณากรอกรหัสยกเลิก')).toBeInTheDocument();
    expect(spy).not.toHaveBeenCalled();
  });

  it('cancels with the code (trimmed, uppercased) and closes', async () => {
    const { api, onCancelled, user } = setup();
    const spy = vi
      .spyOn(api, 'cancelBooking')
      .mockResolvedValue(makeBooking({ id: 5, status: 'CANCELLED' }));

    await user.type(screen.getByLabelText('รหัสยกเลิก'), ' k7q2-m9xa ');
    await user.click(screen.getByRole('button', { name: 'ยืนยันยกเลิก' }));

    await vi.waitFor(() => expect(onCancelled).toHaveBeenCalled());
    expect(spy).toHaveBeenCalledWith(5, 'K7Q2-M9XA');
  });

  it('shows "รหัสยกเลิกไม่ถูกต้อง" on 403 and stays open', async () => {
    const { api, onCancelled, user } = setup();
    vi.spyOn(api, 'cancelBooking').mockRejectedValue(
      new ApiError(403, 'INVALID_CANCEL_CODE', 'x'),
    );

    await user.type(screen.getByLabelText('รหัสยกเลิก'), 'WRONG');
    await user.click(screen.getByRole('button', { name: 'ยืนยันยกเลิก' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'รหัสยกเลิกไม่ถูกต้อง',
    );
    expect(onCancelled).not.toHaveBeenCalled();
  });

  it('shows "การจองนี้ถูกยกเลิกไปแล้ว" on 409 BOOKING_ALREADY_CANCELLED', async () => {
    const { api, user } = setup();
    vi.spyOn(api, 'cancelBooking').mockRejectedValue(
      new ApiError(409, 'BOOKING_ALREADY_CANCELLED', 'x'),
    );

    await user.type(screen.getByLabelText('รหัสยกเลิก'), 'ABCD-EFGH');
    await user.click(screen.getByRole('button', { name: 'ยืนยันยกเลิก' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'การจองนี้ถูกยกเลิกไปแล้ว',
    );
  });

  it('closes on the close button', async () => {
    const { onClose, user } = setup();
    await user.click(screen.getByRole('button', { name: 'ปิด' }));
    expect(onClose).toHaveBeenCalled();
  });
});
