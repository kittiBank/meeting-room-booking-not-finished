import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ListBookingsQueryDto } from './list-bookings.query.js';

async function check(query: Record<string, string>) {
  const dto = plainToInstance(ListBookingsQueryDto, query);
  const errors = await validate(dto);
  return { dto, fields: errors.map((e) => e.property).sort() };
}

describe('ListBookingsQueryDto', () => {
  it('accepts a date only', async () => {
    const { fields } = await check({ date: '2026-12-09' });
    expect(fields).toEqual([]);
  });

  it('transforms roomId from query string to number', async () => {
    const { dto, fields } = await check({ date: '2026-12-09', roomId: '2' });
    expect(fields).toEqual([]);
    expect(dto.roomId).toBe(2);
  });

  it('requires date', async () => {
    expect((await check({})).fields).toEqual(['date']);
  });

  it.each([
    ['wrong format', '09/12/2026'],
    ['datetime', '2026-12-09T00:00:00Z'],
    ['impossible date', '2026-02-30'],
    ['empty', ''],
  ])('rejects date: %s', async (_label, date) => {
    expect((await check({ date })).fields).toEqual(['date']);
  });

  it.each([['abc'], ['1.5'], ['0']])('rejects roomId: %s', async (roomId) => {
    expect((await check({ date: '2026-12-09', roomId })).fields).toEqual([
      'roomId',
    ]);
  });
});
