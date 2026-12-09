import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from './App';
import { createMockApi } from './api/mock/mock-api';
import { todayInBangkok } from './lib/date';
import { ROOMS } from './test/fixtures';
import { renderWithApi } from './test/render';

async function book(
  user: ReturnType<typeof userEvent.setup>,
  name: string,
  start: string,
  end: string,
) {
  await user.selectOptions(
    screen.getByLabelText('ห้อง', { selector: '#booking-room' }),
    '1',
  );
  await user.type(screen.getByLabelText('ชื่อผู้จอง'), name);
  await user.type(screen.getByLabelText('เวลาเริ่ม'), start);
  await user.type(screen.getByLabelText('เวลาสิ้นสุด'), end);
  await user.click(screen.getByRole('button', { name: 'จองห้อง' }));
}

describe('App flow (mock API)', () => {
  it('book → listed → conflict → cancel with code → gone → re-book', async () => {
    const api = createMockApi({
      seed: { rooms: ROOMS, bookings: [] },
      delayMs: 0,
    });
    const user = userEvent.setup();
    renderWithApi(<App />, api);

    expect(await screen.findByText('ไม่มีการจองในวันนี้')).toBeInTheDocument();
    expect(
      screen.getByLabelText('วันที่', { selector: '#filter-date' }),
    ).toHaveValue(todayInBangkok());

    // 1. book
    await book(user, 'Bank', '09:00', '10:00');
    const code =
      (await screen.findByText(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/)).textContent ?? '';
    const table = await screen.findByRole('table');
    expect(within(table).getByText('Bank')).toBeInTheDocument();
    expect(within(table).getByText('09:00 – 10:00')).toBeInTheDocument();

    // 2. conflict
    await book(user, 'Fon', '09:30', '10:30');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'ห้องนี้ถูกจองแล้วในช่วงเวลาดังกล่าว',
    );

    // 3. cancel with wrong then right code
    await user.click(
      within(table).getByRole('button', { name: /ยกเลิกการจองของ Bank/ }),
    );
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('รหัสยกเลิก'), 'WRON-GXXX');
    await user.click(within(dialog).getByRole('button', { name: 'ยืนยันยกเลิก' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'รหัสยกเลิกไม่ถูกต้อง',
    );

    await user.clear(within(dialog).getByLabelText('รหัสยกเลิก'));
    await user.type(within(dialog).getByLabelText('รหัสยกเลิก'), code);
    await user.click(within(dialog).getByRole('button', { name: 'ยืนยันยกเลิก' }));

    expect(
      await screen.findByText('ยกเลิกการจองเรียบร้อยแล้ว'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await screen.findByText('ไม่มีการจองในวันนี้')).toBeInTheDocument();

    // 4. same slot is free again (form kept "Fon" + times after the conflict)
    await user.click(screen.getByRole('button', { name: 'จองห้อง' }));
    expect(
      await within(await screen.findByRole('table')).findByText('Fon'),
    ).toBeInTheDocument();
  });
});
