import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CancelBookingDto } from './cancel-booking.dto.js';

async function failedFields(body: Record<string, unknown>): Promise<string[]> {
  const errors = await validate(plainToInstance(CancelBookingDto, body));
  return errors.map((e) => e.property);
}

describe('CancelBookingDto', () => {
  it('accepts a cancelCode', async () => {
    await expect(failedFields({ cancelCode: 'K7Q2-M9XA' })).resolves.toEqual(
      [],
    );
  });

  it.each([
    ['missing', {}],
    ['empty', { cancelCode: '' }],
    ['whitespace', { cancelCode: '   ' }],
    ['not a string', { cancelCode: 1234 }],
    ['too long', { cancelCode: 'A'.repeat(51) }],
  ])('rejects cancelCode: %s', async (_label, body) => {
    await expect(failedFields(body)).resolves.toEqual(['cancelCode']);
  });
});
