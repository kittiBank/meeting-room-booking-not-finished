import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CancelCodeNotice } from './CancelCodeNotice';

describe('CancelCodeNotice', () => {
  it('shows the code, a one-time warning, and copies to clipboard', async () => {
    const user = userEvent.setup();
    const writeText = vi
      .spyOn(navigator.clipboard, 'writeText')
      .mockResolvedValue();

    render(<CancelCodeNotice cancelCode="K7Q2-M9XA" onDismiss={() => {}} />);

    expect(screen.getByText('K7Q2-M9XA')).toBeInTheDocument();
    expect(screen.getByText(/แสดงเพียงครั้งเดียว/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'คัดลอก' }));
    expect(writeText).toHaveBeenCalledWith('K7Q2-M9XA');
    expect(
      await screen.findByRole('button', { name: 'คัดลอกแล้ว' }),
    ).toBeInTheDocument();
  });
});
