import { HttpStatus } from '@nestjs/common';
import { ValidationError } from 'class-validator';
import { AppException } from '../errors/app.exception.js';
import { ErrorDetail } from '../errors/error-code.js';

export const VALIDATION_MESSAGE = 'ข้อมูลไม่ถูกต้อง';

function toDetails(errors: ValidationError[], parentPath = ''): ErrorDetail[] {
  return errors.flatMap((error) => {
    const field = parentPath
      ? `${parentPath}.${error.property}`
      : error.property;
    const own = Object.values(error.constraints ?? {}).map((message) => ({
      field,
      message,
    }));
    return [...own, ...toDetails(error.children ?? [], field)];
  });
}

export function validationExceptionFactory(
  errors: ValidationError[],
): AppException {
  return new AppException(
    HttpStatus.BAD_REQUEST,
    'VALIDATION_ERROR',
    VALIDATION_MESSAGE,
    toDetails(errors),
  );
}
