/** Error codes from docs/api-spec.md (+ NOT_FOUND for unknown routes). */
export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'INVALID_CANCEL_CODE'
  | 'ROOM_NOT_FOUND'
  | 'BOOKING_NOT_FOUND'
  | 'BOOKING_CONFLICT'
  | 'BOOKING_ALREADY_CANCELLED'
  | 'NOT_FOUND'
  | 'INTERNAL_ERROR';

export interface ErrorDetail {
  field: string;
  message: string;
}

export interface ErrorResponseBody {
  statusCode: number;
  error: ErrorCode;
  message: string;
  details?: ErrorDetail[];
}
