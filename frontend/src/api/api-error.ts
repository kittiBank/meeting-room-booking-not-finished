import type { ApiErrorBody, ApiErrorDetail } from './types';

export const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_CANCEL_CODE: 'INVALID_CANCEL_CODE',
  ROOM_NOT_FOUND: 'ROOM_NOT_FOUND',
  BOOKING_NOT_FOUND: 'BOOKING_NOT_FOUND',
  BOOKING_CONFLICT: 'BOOKING_CONFLICT',
  BOOKING_ALREADY_CANCELLED: 'BOOKING_ALREADY_CANCELLED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  /** FE-only: request never reached the server */
  NETWORK_ERROR: 'NETWORK_ERROR',
} as const;

export class ApiError extends Error {
  readonly statusCode: number;
  /** `error` field from the API body, e.g. BOOKING_CONFLICT */
  readonly code: string;
  readonly details: ApiErrorDetail[];

  constructor(
    statusCode: number,
    code: string,
    message: string,
    details: ApiErrorDetail[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }

  static fromResponse(statusCode: number, body: unknown): ApiError {
    if (isApiErrorBody(body)) {
      return new ApiError(statusCode, body.error, body.message, body.details);
    }
    return new ApiError(
      statusCode,
      ERROR_CODES.INTERNAL_ERROR,
      `Unexpected response (${statusCode})`,
    );
  }

  static network(): ApiError {
    return new ApiError(0, ERROR_CODES.NETWORK_ERROR, 'Network error');
  }
}

function isApiErrorBody(body: unknown): body is ApiErrorBody {
  return (
    typeof body === 'object' &&
    body !== null &&
    'error' in body &&
    typeof body.error === 'string' &&
    'message' in body &&
    typeof body.message === 'string'
  );
}
