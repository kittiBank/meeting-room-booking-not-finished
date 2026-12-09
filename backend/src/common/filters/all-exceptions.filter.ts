import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';
import { AppException } from '../errors/app.exception.js';
import { ErrorResponseBody } from '../errors/error-code.js';
import { VALIDATION_MESSAGE } from '../pipes/validation-exception.factory.js';

const INTERNAL_MESSAGE = 'เกิดข้อผิดพลาดภายในระบบ';
const NOT_FOUND_MESSAGE = 'ไม่พบสิ่งที่ร้องขอ';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const body = this.toBody(exception);
    if (body.statusCode >= 500) {
      this.logger.error(
        exception instanceof Error ? exception.stack : String(exception),
      );
    }
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(body.statusCode)
      .json(body);
  }

  private toBody(exception: unknown): ErrorResponseBody {
    if (exception instanceof AppException) return exception.getResponse();

    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      if (statusCode === Number(HttpStatus.BAD_REQUEST)) {
        // e.g. malformed JSON body from the body parser
        return {
          statusCode,
          error: 'VALIDATION_ERROR',
          message: VALIDATION_MESSAGE,
        };
      }
      if (statusCode === Number(HttpStatus.NOT_FOUND)) {
        return { statusCode, error: 'NOT_FOUND', message: NOT_FOUND_MESSAGE };
      }
    }

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      error: 'INTERNAL_ERROR',
      message: INTERNAL_MESSAGE,
    };
  }
}
