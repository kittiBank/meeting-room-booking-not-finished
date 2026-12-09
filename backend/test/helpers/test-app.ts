import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { App } from 'supertest/types.js';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/app.setup.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';

export interface TestContext {
  app: INestApplication<App>;
  prisma: PrismaService;
}

export async function createTestApp(): Promise<TestContext> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>({
    logger: false,
  });
  configureApp(app);
  await app.init();
  return { app, prisma: app.get(PrismaService) };
}

export const TEST_ROOMS = [
  { id: 1, name: 'Room A', capacity: 4 },
  { id: 2, name: 'Room B', capacity: 6 },
  { id: 3, name: 'Room C', capacity: null },
];

/** Empties the test DB and inserts fixed rooms (ids 1–3). */
export async function resetDb(prisma: PrismaService): Promise<void> {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE bookings, rooms RESTART IDENTITY CASCADE',
  );
  await prisma.room.createMany({ data: TEST_ROOMS });
  await prisma.$executeRawUnsafe(
    "SELECT setval(pg_get_serial_sequence('rooms', 'id'), (SELECT MAX(id) FROM rooms))",
  );
}
