import { ValidationError } from 'class-validator';
import { AppException } from '../errors/app.exception.js';
import { validationExceptionFactory } from './validation-exception.factory.js';

function makeError(
  property: string,
  constraints?: Record<string, string>,
  children: ValidationError[] = [],
): ValidationError {
  const error = new ValidationError();
  error.property = property;
  error.constraints = constraints;
  error.children = children;
  return error;
}

describe('validationExceptionFactory', () => {
  it('returns a 400 VALIDATION_ERROR AppException', () => {
    const ex = validationExceptionFactory([
      makeError('bookerName', { isNotEmpty: 'bookerName should not be empty' }),
    ]);
    expect(ex).toBeInstanceOf(AppException);
    expect(ex.getStatus()).toBe(400);
    expect(ex.getResponse()).toMatchObject({
      statusCode: 400,
      error: 'VALIDATION_ERROR',
    });
  });

  it('emits one detail per failed constraint', () => {
    const ex = validationExceptionFactory([
      makeError('bookerName', {
        isString: 'must be string',
        length: 'too long',
      }),
      makeError('roomId', { isInt: 'must be int' }),
    ]);
    expect(ex.getResponse()).toMatchObject({
      details: [
        { field: 'bookerName', message: 'must be string' },
        { field: 'bookerName', message: 'too long' },
        { field: 'roomId', message: 'must be int' },
      ],
    });
  });

  it('flattens nested errors into dotted field paths', () => {
    const ex = validationExceptionFactory([
      makeError('room', undefined, [makeError('id', { isInt: 'must be int' })]),
    ]);
    expect(ex.getResponse()).toMatchObject({
      details: [{ field: 'room.id', message: 'must be int' }],
    });
  });
});
