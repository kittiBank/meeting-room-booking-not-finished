import { existsSync } from 'node:fs';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

if (existsSync('.env')) process.loadEnvFile('.env');

const ROOMS = [
  { name: 'Room A', capacity: 4 },
  { name: 'Room B', capacity: 6 },
  { name: 'Room C', capacity: 8 },
  { name: 'Board Room', capacity: 12 },
  { name: 'Training Room', capacity: 20 },
];

async function main(): Promise<void> {
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });
  try {
    for (const room of ROOMS) {
      await prisma.room.upsert({
        where: { name: room.name },
        update: { capacity: room.capacity },
        create: room,
      });
    }
    console.log(`Seeded ${ROOMS.length} rooms`);
  } finally {
    await prisma.$disconnect();
  }
}

await main();
