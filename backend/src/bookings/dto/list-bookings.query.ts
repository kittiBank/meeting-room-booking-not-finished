import { Type } from 'class-transformer';
import {
  IsDefined,
  IsISO8601,
  IsInt,
  IsOptional,
  Matches,
  Min,
} from 'class-validator';

const DATE_MESSAGE = 'date ต้องอยู่ในรูปแบบ YYYY-MM-DD';

export class ListBookingsQueryDto {
  /** Calendar day in Asia/Bangkok */
  @IsDefined({ message: 'กรุณาระบุวันที่ (date)' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: DATE_MESSAGE })
  @IsISO8601({ strict: true }, { message: DATE_MESSAGE })
  date: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'roomId ต้องเป็นจำนวนเต็ม' })
  @Min(1, { message: 'roomId ต้องมากกว่า 0' })
  roomId?: number;
}
