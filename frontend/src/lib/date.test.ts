import { describe, expect, it } from 'vitest';
import {
  bangkokDateOf,
  bangkokToUtcIso,
  formatBangkokTime,
  todayInBangkok,
} from './date';

describe('date helpers (Asia/Bangkok, UTC+7)', () => {
  it('todayInBangkok uses the Bangkok calendar day, not UTC', () => {
    // 2026-12-09T18:30Z = 2026-12-10 01:30 in Bangkok
    expect(todayInBangkok(new Date('2026-12-09T18:30:00.000Z'))).toBe(
      '2026-12-10',
    );
    expect(todayInBangkok(new Date('2026-12-09T02:00:00.000Z'))).toBe(
      '2026-12-09',
    );
  });

  it('bangkokToUtcIso converts Bangkok date + time to UTC ISO', () => {
    expect(bangkokToUtcIso('2026-12-09', '09:00')).toBe(
      '2026-12-09T02:00:00.000Z',
    );
    // early morning in Bangkok is the previous day in UTC
    expect(bangkokToUtcIso('2026-12-09', '05:30')).toBe(
      '2026-12-08T22:30:00.000Z',
    );
  });

  it('formatBangkokTime shows HH:mm in Bangkok time (24h)', () => {
    expect(formatBangkokTime('2026-12-09T02:00:00.000Z')).toBe('09:00');
    expect(formatBangkokTime('2026-12-09T17:00:00.000Z')).toBe('00:00');
    expect(formatBangkokTime('2026-12-09T10:45:00.000Z')).toBe('17:45');
  });

  it('bangkokDateOf returns the Bangkok calendar date of an instant', () => {
    expect(bangkokDateOf('2026-12-09T17:00:00.000Z')).toBe('2026-12-10');
    expect(bangkokDateOf('2026-12-09T16:59:00.000Z')).toBe('2026-12-09');
  });
});
