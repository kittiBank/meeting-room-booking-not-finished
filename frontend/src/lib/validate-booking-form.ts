export interface BookingFormValues {
  roomId: string;
  bookerName: string;
  /** YYYY-MM-DD (Bangkok) */
  date: string;
  /** HH:mm (Bangkok) */
  startTime: string;
  endTime: string;
}

export type BookingFormField = keyof BookingFormValues;
export type BookingFormErrors = Partial<Record<BookingFormField, string>>;

export const BOOKER_NAME_MAX = 100;

/** Client-side checks for UX only — BE remains the source of truth. */
export function validateBookingForm(
  values: BookingFormValues,
): BookingFormErrors {
  const errors: BookingFormErrors = {};
  const name = values.bookerName.trim();

  if (!values.roomId) errors.roomId = 'กรุณาเลือกห้อง';
  if (!name) errors.bookerName = 'กรุณากรอกชื่อผู้จอง';
  else if (name.length > BOOKER_NAME_MAX) {
    errors.bookerName = `ชื่อผู้จองต้องไม่เกิน ${BOOKER_NAME_MAX} ตัวอักษร`;
  }
  if (!values.date) errors.date = 'กรุณาเลือกวันที่';
  if (!values.startTime) errors.startTime = 'กรุณาเลือกเวลาเริ่ม';
  if (!values.endTime) errors.endTime = 'กรุณาเลือกเวลาสิ้นสุด';
  // HH:mm strings compare correctly lexicographically
  else if (values.startTime && values.startTime >= values.endTime) {
    errors.endTime = 'เวลาสิ้นสุดต้องมากกว่าเวลาเริ่ม';
  }
  return errors;
}
