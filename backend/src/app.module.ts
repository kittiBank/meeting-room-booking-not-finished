import { Module } from '@nestjs/common';
import { BookingsModule } from './bookings/bookings.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { RoomsModule } from './rooms/rooms.module.js';

@Module({
  imports: [PrismaModule, RoomsModule, BookingsModule],
})
export class AppModule {}
