import { Transform } from 'class-transformer';
import { IsDefined, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CancelBookingDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsDefined({ message: 'กรุณากรอกรหัสยกเลิก' })
  @IsString({ message: 'cancelCode ต้องเป็นข้อความ' })
  @IsNotEmpty({ message: 'กรุณากรอกรหัสยกเลิก' })
  @MaxLength(50, { message: 'cancelCode ยาวเกินไป' })
  cancelCode: string;
}
