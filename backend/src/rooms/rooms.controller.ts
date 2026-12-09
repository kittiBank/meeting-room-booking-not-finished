import { Controller, Get } from '@nestjs/common';
import { RoomResponse } from './room.types.js';
import { RoomsService } from './rooms.service.js';

@Controller('rooms')
export class RoomsController {
  constructor(private readonly roomsService: RoomsService) {}

  @Get()
  findAll(): Promise<RoomResponse[]> {
    return this.roomsService.findAll();
  }
}
