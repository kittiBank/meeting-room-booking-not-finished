import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { RoomResponse } from './room.types.js';

@Injectable()
export class RoomsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(): Promise<RoomResponse[]> {
    return this.prisma.room.findMany({
      select: { id: true, name: true, capacity: true },
      orderBy: { id: 'asc' },
    });
  }
}
