import { PrismaService } from '../prisma/prisma.service.js';
import { RoomsService } from './rooms.service.js';

describe('RoomsService', () => {
  const findMany = vi.fn();
  const prisma = { room: { findMany } } as unknown as PrismaService;
  const service = new RoomsService(prisma);

  beforeEach(() => findMany.mockReset());

  describe('findAll', () => {
    it('returns rooms ordered by id with public fields only', async () => {
      const rooms = [{ id: 1, name: 'Room A', capacity: 4 }];
      findMany.mockResolvedValue(rooms);

      await expect(service.findAll()).resolves.toEqual(rooms);
      expect(findMany).toHaveBeenCalledWith({
        select: { id: true, name: true, capacity: true },
        orderBy: { id: 'asc' },
      });
    });
  });
});
