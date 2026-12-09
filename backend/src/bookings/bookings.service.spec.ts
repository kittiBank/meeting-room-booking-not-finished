import { AppException } from '../common/errors/app.exception.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { BookingsService } from './bookings.service.js';
import { hashCancelCode, verifyCancelCode } from './cancel-code.js';
import { CancelBookingDto } from './dto/cancel-booking.dto.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { ListBookingsQueryDto } from './dto/list-bookings.query.js';

function dto(overrides: Partial<CreateBookingDto> = {}): CreateBookingDto {
  return Object.assign(new CreateBookingDto(), {
    roomId: 1,
    bookerName: 'Bank',
    startTime: '2026-12-09T02:00:00.000Z',
    endTime: '2026-12-09T03:00:00.000Z',
    ...overrides,
  });
}

function bookingRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 10,
    roomId: 1,
    bookerName: 'Bank',
    startTime: new Date('2026-12-09T02:00:00.000Z'),
    endTime: new Date('2026-12-09T03:00:00.000Z'),
    status: 'ACTIVE',
    cancelCodeHash: 'scrypt$aa$bb',
    cancelledAt: null,
    createdAt: new Date('2026-12-09T01:00:00.000Z'),
    ...overrides,
  };
}

async function expectAppError(
  promise: Promise<unknown>,
  status: number,
  error: string,
): Promise<void> {
  const ex: unknown = await promise.then(
    () => undefined,
    (e: unknown) => e,
  );
  expect(ex).toBeInstanceOf(AppException);
  const appEx = ex as AppException;
  expect(appEx.getStatus()).toBe(status);
  expect(appEx.getResponse().error).toBe(error);
}

describe('BookingsService', () => {
  const tx = {
    $queryRaw: vi.fn(),
    booking: { findFirst: vi.fn(), create: vi.fn() },
  };
  const prisma = {
    $transaction: vi.fn((fn: (t: typeof tx) => Promise<unknown>) => fn(tx)),
    booking: { findMany: vi.fn(), findUnique: vi.fn(), updateMany: vi.fn() },
  };
  const service = new BookingsService(prisma as unknown as PrismaService);

  beforeEach(() => {
    vi.clearAllMocks();
    tx.$queryRaw.mockResolvedValue([{ id: 1 }]);
    tx.booking.findFirst.mockResolvedValue(null);
    tx.booking.create.mockImplementation(
      ({ data }: { data: Record<string, unknown> }) =>
        Promise.resolve(bookingRow(data)),
    );
  });

  describe('create', () => {
    it('rejects start == end with 400 VALIDATION_ERROR', async () => {
      await expectAppError(
        service.create(dto({ endTime: '2026-12-09T02:00:00.000Z' })),
        400,
        'VALIDATION_ERROR',
      );
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('rejects start > end with 400 VALIDATION_ERROR', async () => {
      await expectAppError(
        service.create(dto({ endTime: '2026-12-09T01:00:00.000Z' })),
        400,
        'VALIDATION_ERROR',
      );
    });

    it('rejects an unknown room with 404 ROOM_NOT_FOUND', async () => {
      tx.$queryRaw.mockResolvedValue([]);
      await expectAppError(service.create(dto()), 404, 'ROOM_NOT_FOUND');
      expect(tx.booking.create).not.toHaveBeenCalled();
    });

    it('rejects an overlapping ACTIVE booking with 409 BOOKING_CONFLICT', async () => {
      tx.booking.findFirst.mockResolvedValue({ id: 99 });
      await expectAppError(service.create(dto()), 409, 'BOOKING_CONFLICT');
      expect(tx.booking.create).not.toHaveBeenCalled();
    });

    it('checks overlap as: same room, ACTIVE, existing.start < newEnd AND existing.end > newStart', async () => {
      await service.create(dto());
      expect(tx.booking.findFirst).toHaveBeenCalledWith({
        where: {
          roomId: 1,
          status: 'ACTIVE',
          startTime: { lt: new Date('2026-12-09T03:00:00.000Z') },
          endTime: { gt: new Date('2026-12-09T02:00:00.000Z') },
        },
        select: { id: true },
      });
    });

    it('locks the room row inside the transaction before checking overlap', async () => {
      await service.create(dto());
      const sql = (tx.$queryRaw.mock.calls[0][0] as string[]).join('?');
      expect(sql).toMatch(/FOR UPDATE/);
      expect(tx.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(
        tx.booking.findFirst.mock.invocationCallOrder[0],
      );
    });

    it('returns the booking with a one-time cancelCode and stores only its hash', async () => {
      const result = await service.create(dto());

      expect(result.cancelCode).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
      const { data } = tx.booking.create.mock.calls[0][0] as {
        data: { cancelCodeHash: string };
      };
      expect(data.cancelCodeHash).not.toContain(result.cancelCode);
      await expect(
        verifyCancelCode(result.cancelCode, data.cancelCodeHash),
      ).resolves.toBe(true);
      expect(result).not.toHaveProperty('cancelCodeHash');
      expect(result).toMatchObject({
        id: 10,
        roomId: 1,
        bookerName: 'Bank',
        status: 'ACTIVE',
        cancelledAt: null,
      });
    });
  });
  describe('findByDate', () => {
    const query = (roomId?: number): ListBookingsQueryDto =>
      Object.assign(new ListBookingsQueryDto(), { date: '2026-12-09', roomId });

    it('queries ACTIVE bookings overlapping the Bangkok day, ordered by startTime', async () => {
      prisma.booking.findMany.mockResolvedValue([]);
      await service.findByDate(query());
      expect(prisma.booking.findMany).toHaveBeenCalledWith({
        where: {
          status: 'ACTIVE',
          startTime: { lt: new Date('2026-12-09T17:00:00.000Z') },
          endTime: { gt: new Date('2026-12-08T17:00:00.000Z') },
        },
        orderBy: [{ startTime: 'asc' }, { id: 'asc' }],
      });
    });

    it('filters by roomId when given', async () => {
      prisma.booking.findMany.mockResolvedValue([]);
      await service.findByDate(query(2));
      expect(prisma.booking.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ roomId: 2 }),
        }),
      );
    });

    it('never returns cancelCodeHash or cancelCode', async () => {
      prisma.booking.findMany.mockResolvedValue([bookingRow()]);
      const [item] = await service.findByDate(query());
      expect(item).not.toHaveProperty('cancelCodeHash');
      expect(item).not.toHaveProperty('cancelCode');
      expect(item).toMatchObject({ id: 10, bookerName: 'Bank' });
    });
  });
  describe('cancel', () => {
    const CODE = 'K7Q2-M9XA';
    let hash: string;
    const cancelDto = (cancelCode: string): CancelBookingDto =>
      Object.assign(new CancelBookingDto(), { cancelCode });

    beforeAll(async () => {
      hash = await hashCancelCode(CODE);
    });

    beforeEach(() => {
      prisma.booking.findUnique.mockResolvedValue(
        bookingRow({ cancelCodeHash: hash }),
      );
      prisma.booking.updateMany.mockResolvedValue({ count: 1 });
    });

    it('404 BOOKING_NOT_FOUND when the booking does not exist', async () => {
      prisma.booking.findUnique.mockResolvedValue(null);
      await expectAppError(
        service.cancel(10, cancelDto(CODE)),
        404,
        'BOOKING_NOT_FOUND',
      );
    });

    it('403 INVALID_CANCEL_CODE for a wrong code (and does not update)', async () => {
      await expectAppError(
        service.cancel(10, cancelDto('WRNG-CODE')),
        403,
        'INVALID_CANCEL_CODE',
      );
      expect(prisma.booking.updateMany).not.toHaveBeenCalled();
    });

    it('403 (not 409) for a wrong code on an already-cancelled booking', async () => {
      prisma.booking.findUnique.mockResolvedValue(
        bookingRow({ cancelCodeHash: hash, status: 'CANCELLED' }),
      );
      await expectAppError(
        service.cancel(10, cancelDto('WRNG-CODE')),
        403,
        'INVALID_CANCEL_CODE',
      );
    });

    it('409 BOOKING_ALREADY_CANCELLED for the right code on a cancelled booking', async () => {
      prisma.booking.findUnique.mockResolvedValue(
        bookingRow({ cancelCodeHash: hash, status: 'CANCELLED' }),
      );
      await expectAppError(
        service.cancel(10, cancelDto(CODE)),
        409,
        'BOOKING_ALREADY_CANCELLED',
      );
      expect(prisma.booking.updateMany).not.toHaveBeenCalled();
    });

    it('409 BOOKING_ALREADY_CANCELLED when a concurrent cancel wins the race', async () => {
      prisma.booking.updateMany.mockResolvedValue({ count: 0 });
      await expectAppError(
        service.cancel(10, cancelDto(CODE)),
        409,
        'BOOKING_ALREADY_CANCELLED',
      );
    });

    it('soft-deletes: sets status CANCELLED + cancelledAt only while ACTIVE', async () => {
      const result = await service.cancel(10, cancelDto(CODE));

      expect(prisma.booking.updateMany).toHaveBeenCalledWith({
        where: { id: 10, status: 'ACTIVE' },
        data: { status: 'CANCELLED', cancelledAt: expect.any(Date) },
      });
      expect(result.status).toBe('CANCELLED');
      expect(result.cancelledAt).toBeInstanceOf(Date);
      expect(result).not.toHaveProperty('cancelCodeHash');
    });
  });
});
