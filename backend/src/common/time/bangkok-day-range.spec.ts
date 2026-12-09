import { bangkokDayRange } from './bangkok-day-range.js';

describe('bangkokDayRange', () => {
  it('maps a Bangkok calendar day to the UTC range [00:00+07, next 00:00+07)', () => {
    expect(bangkokDayRange('2026-12-09')).toEqual({
      start: new Date('2026-12-08T17:00:00.000Z'),
      end: new Date('2026-12-09T17:00:00.000Z'),
    });
  });

  it('handles month/year boundaries', () => {
    expect(bangkokDayRange('2027-01-01')).toEqual({
      start: new Date('2026-12-31T17:00:00.000Z'),
      end: new Date('2027-01-01T17:00:00.000Z'),
    });
  });
});
