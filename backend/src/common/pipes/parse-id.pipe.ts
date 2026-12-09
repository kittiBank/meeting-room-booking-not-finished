import { HttpStatus, ParseIntPipe } from '@nestjs/common';
import { AppException } from '../errors/app.exception.js';
import { VALIDATION_MESSAGE } from './validation-exception.factory.js';

/** ParseIntPipe for an `:id` path param that fails with our VALIDATION_ERROR format. */
export function parseIdPipe(field = 'id'): ParseIntPipe {
  return new ParseIntPipe({
    exceptionFactory: () =>
      new AppException(
        HttpStatus.BAD_REQUEST,
        'VALIDATION_ERROR',
        VALIDATION_MESSAGE,
        [{ field, message: `${field} ต้องเป็นจำนวนเต็ม` }],
      ),
  });
}
