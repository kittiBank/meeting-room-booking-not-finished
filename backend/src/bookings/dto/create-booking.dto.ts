import { Transform } from 'class-transformer';
import {
  IsDefined,
  IsISO8601,
  IsInt,
  IsString,
  Length,
  Matches,
  Min,
} from 'class-validator';

/** Full date-time with an explicit timezone (Z or ±hh:mm) — no ambiguous local times. */
const ISO_DATETIME_WITH_TZ =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/;
const DATETIME_MESSAGE =
  '$property ต้องเป็นวันเวลา ISO 8601 พร้อม timezone เช่น 2026-12-09T02:00:00.000Z';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class CreateBookingDto {
  @IsDefined({ message: 'กรุณาเลือกห้อง' })
  @IsInt({ message: 'roomId ต้องเป็นจำนวนเต็ม' })
  @Min(1, { message: 'roomId ต้องมากกว่า 0' })
  roomId: number;

  @Transform(trim)
  @IsDefined({ message: 'กรุณากรอกชื่อผู้จอง' })
  @IsString({ message: 'bookerName ต้องเป็นข้อความ' })
  @Length(1, 100, { message: 'ชื่อผู้จองต้องยาว 1–100 ตัวอักษร' })
  bookerName: string;

  @IsDefined({ message: 'กรุณาระบุเวลาเริ่ม' })
  @IsISO8601({ strict: true }, { message: DATETIME_MESSAGE })
  @Matches(ISO_DATETIME_WITH_TZ, { message: DATETIME_MESSAGE })
  startTime: string;

  @IsDefined({ message: 'กรุณาระบุเวลาสิ้นสุด' })
  @IsISO8601({ strict: true }, { message: DATETIME_MESSAGE })
  @Matches(ISO_DATETIME_WITH_TZ, { message: DATETIME_MESSAGE })
  endTime: string;
}
