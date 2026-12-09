import { ApiError, ERROR_CODES } from '../api/api-error';

export const GENERIC_ERROR_MESSAGE = 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง';

const MESSAGES: Record<string, string> = {
  [ERROR_CODES.BOOKING_CONFLICT]: 'ห้องนี้ถูกจองแล้วในช่วงเวลาดังกล่าว',
  [ERROR_CODES.INVALID_CANCEL_CODE]: 'รหัสยกเลิกไม่ถูกต้อง',
  [ERROR_CODES.BOOKING_ALREADY_CANCELLED]: 'การจองนี้ถูกยกเลิกไปแล้ว',
};

/** User-facing Thai message for any thrown value. 404/500/network → generic. */
export function getErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return GENERIC_ERROR_MESSAGE;
  if (error.code === ERROR_CODES.VALIDATION_ERROR) return error.message;
  return MESSAGES[error.code] ?? GENERIC_ERROR_MESSAGE;
}

export function hasErrorCode(error: unknown, code: string): boolean {
  return error instanceof ApiError && error.code === code;
}
