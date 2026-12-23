export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'USER_NOT_FOUND'
  | 'ROOM_NOT_FOUND'
  | 'ROOM_CLOSED'
  | 'ROOM_FULL'
  | 'NOT_A_MEMBER'
  | 'PLAYLIST_ITEM_NOT_FOUND'
  | 'PLAYLIST_LIMIT_REACHED'
  | 'PLAYLIST_ORDER_INVALID'
  | 'NO_PLAYLIST_ITEM'
  | 'SOURCE_INVALID'
  | 'MESSAGE_INVALID'
  | 'MESSAGE_TOO_LONG'
  | 'STALE_PLAYBACK_STATE'
  | 'NOT_FOUND'
  | 'INTERNAL_ERROR';

const STATUS_BY_CODE: Record<ErrorCode, number> = {
  VALIDATION_ERROR: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  USER_NOT_FOUND: 404,
  ROOM_NOT_FOUND: 404,
  ROOM_CLOSED: 410,
  ROOM_FULL: 409,
  NOT_A_MEMBER: 403,
  PLAYLIST_ITEM_NOT_FOUND: 404,
  PLAYLIST_LIMIT_REACHED: 409,
  PLAYLIST_ORDER_INVALID: 400,
  NO_PLAYLIST_ITEM: 409,
  SOURCE_INVALID: 400,
  MESSAGE_INVALID: 400,
  MESSAGE_TOO_LONG: 400,
  STALE_PLAYBACK_STATE: 409,
  NOT_FOUND: 404,
  INTERNAL_ERROR: 500,
};

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly statusCode: number;
  readonly details?: unknown;

  constructor(code: ErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.statusCode = STATUS_BY_CODE[code] ?? 500;
    this.details = details;
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}
