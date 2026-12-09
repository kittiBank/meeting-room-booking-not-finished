import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateBookingDto } from './create-booking.dto.js';

const valid = {
  roomId: 1,
  bookerName: 'Bank',
  startTime: '2026-12-09T02:00:00.000Z',
  endTime: '2026-12-09T03:00:00.000Z',
};

async function failedFields(body: Record<string, unknown>): Promise<string[]> {
  const errors = await validate(plainToInstance(CreateBookingDto, body));
  return errors.map((e) => e.property).sort();
}

describe('CreateBookingDto', () => {
  it('accepts a valid body', async () => {
    await expect(failedFields(valid)).resolves.toEqual([]);
  });

  it('accepts a time with a +07:00 offset', async () => {
    await expect(
      failedFields({ ...valid, startTime: '2026-12-09T09:00:00+07:00' }),
    ).resolves.toEqual([]);
  });

  it('requires every field', async () => {
    await expect(failedFields({})).resolves.toEqual([
      'bookerName',
      'endTime',
      'roomId',
      'startTime',
    ]);
  });

  it.each([
    ['empty', ''],
    ['whitespace only', '   '],
    ['101 chars', 'a'.repeat(101)],
    ['not a string', 123],
  ])('rejects bookerName: %s', async (_label, bookerName) => {
    await expect(failedFields({ ...valid, bookerName })).resolves.toEqual([
      'bookerName',
    ]);
  });

  it('accepts bookerName of exactly 100 chars and trims it', async () => {
    const dto = plainToInstance(CreateBookingDto, {
      ...valid,
      bookerName: `  ${'a'.repeat(100)}  `,
    });
    await expect(validate(dto)).resolves.toEqual([]);
    expect(dto.bookerName).toBe('a'.repeat(100));
  });

  it.each([
    ['string', '1'],
    ['float', 1.5],
    ['zero', 0],
  ])('rejects roomId: %s', async (_label, roomId) => {
    await expect(failedFields({ ...valid, roomId })).resolves.toEqual([
      'roomId',
    ]);
  });

  it.each([
    ['not a date', 'tomorrow'],
    ['impossible date', '2026-02-30T02:00:00Z'],
    ['missing timezone', '2026-12-09T09:00:00'],
    ['date only', '2026-12-09'],
  ])('rejects startTime: %s', async (_label, startTime) => {
    await expect(failedFields({ ...valid, startTime })).resolves.toEqual([
      'startTime',
    ]);
  });
});
