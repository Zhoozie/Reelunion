import { ZodError } from 'zod';
import { isAppError } from '../../utils/errors.js';

export interface SocketErrorPayload {
  code: string;
  message: string;
  details?: unknown;
}

export function serializeSocketError(error: unknown): SocketErrorPayload {
  if (error instanceof ZodError) {
    return {
      code: 'VALIDATION_ERROR',
      message: 'Invalid socket payload',
      details: error.issues,
    };
  }
  if (isAppError(error)) {
    return {
      code: error.code,
      message: error.message,
      ...(error.details !== undefined ? { details: error.details } : {}),
    };
  }
  if (error instanceof Error && error.message === 'UNAUTHORIZED') {
    return { code: 'UNAUTHORIZED', message: 'Unauthorized' };
  }
  return { code: 'INTERNAL_ERROR', message: 'Internal server error' };
}
