import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/api-error';
import { createMockApi } from '../api/mock/mock-api';
import { ROOMS } from '../test/fixtures';
import { renderWithApi } from '../test/render';
import { BookingForm } from './BookingForm';

function setup() {
  const api = createMockApi({
    seed: { rooms: ROOMS, bookings: [] },
    delayMs: 0,
  });
  const onCreated = vi.fn();
  const user = userEvent.setup();
  renderWithApi(
    <BookingForm
      rooms={ROOMS}
      defaultDate="2026-12-09"
      onCreated={onCreated}
    />,
    api,
  );
  return { api, onCreated, user };
}

async function fill(
  user: ReturnType<typeof userEvent.setup>,
  values: { room?: string; name?: string; start?: string; end?: string },
) {
  if (values.room)
    await user.selectOptions(screen.getByLabelText('ห้อง'), values.room);
  if (values.name !== undefined) {
    await user.clear(screen.getByLabelText('ชื่อผู้จอง'));
    if (values.name)
      await user.type(screen.getByLabelText('ชื่อผู้จอง'), values.name);
  }
  if (values.start) {
    await user.clear(screen.getByLabelText('เวลาเริ่ม'));
    await user.type(screen.getByLabelText('เวลาเริ่ม'), values.start);
  }
  if (values.end) {
    await user.clear(screen.getByLabelText('เวลาสิ้นสุด'));
    await user.type(screen.getByLabelText('เวลาสิ้นสุด'), values.end);
  }
}

describe('BookingForm', () => {
  it('shows required errors and does not call the API when empty', async () => {
    const { api, user } = setup();
    const spy = vi.spyOn(api, 'createBooking');

    await user.click(screen.getByRole('button', { name: 'จองห้อง' }));

    expect(screen.getByText('กรุณาเลือกห้อง')).toBeInTheDocument();
    expect(screen.getByText('กรุณากรอกชื่อผู้จอง')).toBeInTheDocument();
    expect(spy).not.toHaveBeenCalled();
  });

  it('shows an error when start >= end', async () => {
    const { api, user } = setup();
    const spy = vi.spyOn(api, 'createBooking');

    await fill(user, { room: '1', name: 'Bank', start: '10:00', end: '09:00' });
    await user.click(screen.getByRole('button', { name: 'จองห้อง' }));

    expect(screen.getByText('เวลาสิ้นสุดต้องมากกว่าเวลาเริ่ม')).toBeInTheDocument();
    expect(spy).not.toHaveBeenCalled();
  });

  it('submits UTC times, reports the created booking and clears the form', async () => {
    const { api, onCreated, user } = setup();
    const spy = vi.spyOn(api, 'createBooking');

    await fill(user, { room: '1', name: 'Bank', start: '09:00', end: '10:00' });
    await user.click(screen.getByRole('button', { name: 'จองห้อง' }));

    await vi.waitFor(() => expect(onCreated).toHaveBeenCalledTimes(1));
    expect(spy).toHaveBeenCalledWith({
      roomId: 1,
      bookerName: 'Bank',
      startTime: '2026-12-09T02:00:00.000Z',
      endTime: '2026-12-09T03:00:00.000Z',
    });
    expect(onCreated.mock.calls[0][0]).toMatchObject({
      cancelCode: expect.any(String),
    });
    expect(screen.getByLabelText('ชื่อผู้จอง')).toHaveValue('');
  });

  it('shows the conflict message on 409 BOOKING_CONFLICT', async () => {
    const { api, user } = setup();
    vi.spyOn(api, 'createBooking').mockRejectedValue(
      new ApiError(409, 'BOOKING_CONFLICT', 'conflict'),
    );

    await fill(user, { room: '1', name: 'Bank', start: '09:00', end: '10:00' });
    await user.click(screen.getByRole('button', { name: 'จองห้อง' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'ห้องนี้ถูกจองแล้วในช่วงเวลาดังกล่าว',
    );
  });

  it('shows 400 details under the related field', async () => {
    const { api, user } = setup();
    vi.spyOn(api, 'createBooking').mockRejectedValue(
      new ApiError(400, 'VALIDATION_ERROR', 'ข้อมูลไม่ถูกต้อง', [
        { field: 'bookerName', message: 'ชื่อจาก server ไม่ถูกต้อง' },
      ]),
    );

    await fill(user, { room: '1', name: 'Bank', start: '09:00', end: '10:00' });
    await user.click(screen.getByRole('button', { name: 'จองห้อง' }));

    expect(await screen.findByText('ชื่อจาก server ไม่ถูกต้อง')).toBeInTheDocument();
    expect(screen.getByLabelText('ชื่อผู้จอง')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  });

  it('shows a generic message on 500', async () => {
    const { api, user } = setup();
    vi.spyOn(api, 'createBooking').mockRejectedValue(
      new ApiError(500, 'INTERNAL_ERROR', 'boom'),
    );

    await fill(user, { room: '1', name: 'Bank', start: '09:00', end: '10:00' });
    await user.click(screen.getByRole('button', { name: 'จองห้อง' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('เกิดข้อผิดพลาด');
  });
});
