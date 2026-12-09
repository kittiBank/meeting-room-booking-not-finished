import { HttpException } from '@nestjs/common';
import { ErrorCode, ErrorDetail, ErrorResponseBody } from './error-code.js';

/** Domain error carrying an api-spec error code; rendered as-is by AllExceptionsFilter. */
export class AppException extends HttpException {
  constructor(
    statusCode: number,
    error: ErrorCode,
    message: string,
    details?: ErrorDetail[],
  ) {
    const body: ErrorResponseBody = { statusCode, error, message };
    if (details) body.details = details;
    super(body, statusCode);
  }

  override getResponse(): ErrorResponseBody {
    return super.getResponse() as ErrorResponseBody;
  }
}
