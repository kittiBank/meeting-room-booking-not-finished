import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/api-error';
import { createMockApi } from '../api/mock/mock-api';
import { ROOMS, at, makeBooking } from '../test/fixtures';
import { renderWithApi } from '../test/render';
import { BookingList } from './BookingList';

describe('BookingList', () => {
  it('shows bookings of the date with room name and Bangkok times, sorted', async () => {
    const api = createMockApi({
      seed: { rooms: ROOMS, bookings: [] },
      delayMs: 0,
    });
    vi.spyOn(api, 'getBookings').mockResolvedValue([
      makeBooking({
        id: 1,
        roomId: 2,
        bookerName: 'Bank',
        startTime: at('09:00'),
        endTime: at('10:00'),
      }),
      makeBooking({
        id: 2,
        roomId: 1,
        bookerName: 'Fon',
        startTime: at('13:30'),
        endTime: at('15:00'),
      }),
    ]);

    renderWithApi(
      <BookingList date="2026-12-09" rooms={ROOMS} onCancel={() => {}} />,
      api,
    );

    const rows = await screen.findAllByRole('row');
    // header + 2 data rows
    expect(rows).toHaveLength(3);
    expect(within(rows[1]).getByText('Room B')).toBeInTheDocument();
    expect(within(rows[1]).getByText('Bank')).toBeInTheDocument();
    expect(within(rows[1]).getByText('09:00 – 10:00')).toBeInTheDocument();
    expect(within(rows[2]).getByText('13:30 – 15:00')).toBeInTheDocument();
    expect(api.getBookings).toHaveBeenCalledWith({
      date: '2026-12-09',
      roomId: undefined,
    });
  });

  it('shows an empty state', async () => {
    const api = createMockApi({
      seed: { rooms: ROOMS, bookings: [] },
      delayMs: 0,
    });
    renderWithApi(
      <BookingList date="2026-12-09" rooms={ROOMS} onCancel={() => {}} />,
      api,
    );
    expect(await screen.findByText('ไม่มีการจองในวันนี้')).toBeInTheDocument();
  });

  it('shows an error state with retry', async () => {
    const api = createMockApi({
      seed: { rooms: ROOMS, bookings: [] },
      delayMs: 0,
    });
    vi.spyOn(api, 'getBookings').mockRejectedValue(
      new ApiError(500, 'INTERNAL_ERROR', 'x'),
    );
    renderWithApi(
      <BookingList date="2026-12-09" rooms={ROOMS} onCancel={() => {}} />,
      api,
    );
    expect(await screen.findByRole('alert')).toHaveTextContent('เกิดข้อผิดพลาด');
    expect(screen.getByRole('button', { name: 'ลองใหม่' })).toBeInTheDocument();
  });

  it('calls onCancel with the booking when the cancel button is clicked', async () => {
    const api = createMockApi({
      seed: { rooms: ROOMS, bookings: [] },
      delayMs: 0,
    });
    const booking = makeBooking({ id: 7 });
    vi.spyOn(api, 'getBookings').mockResolvedValue([booking]);
    const onCancel = vi.fn();

    renderWithApi(
      <BookingList date="2026-12-09" rooms={ROOMS} onCancel={onCancel} />,
      api,
    );
    await userEvent.click(await screen.findByRole('button', { name: /ยกเลิก/ }));
    expect(onCancel).toHaveBeenCalledWith(booking);
  });
});
