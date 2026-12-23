import type { FastifyReply, FastifyRequest } from 'fastify';
import type { UserService } from '../modules/user/user.service.js';
import type { GuestUser } from '../types/domain.js';
import { AppError, isAppError } from '../utils/errors.js';

export function extractBearerToken(header: string | undefined): string | undefined {
  if (!header) return undefined;
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() || undefined;
}

export function requireRequestUser(request: FastifyRequest): GuestUser {
  if (!request.user) {
    throw new AppError('UNAUTHORIZED', 'Missing guest session token');
  }
  return request.user;
}

/** REST 鉴权 preHandler：验证 Bearer Token 并把 GuestUser 写入 request.user */
export function createAuthHook(userService: UserService) {
  return async function authHook(request: FastifyRequest, reply: FastifyReply) {
    try {
      const token = extractBearerToken(request.headers.authorization);
      request.user = userService.authenticateToken(token);
    } catch (error) {
      const appError = isAppError(error)
        ? error
        : new AppError('UNAUTHORIZED', 'Unauthorized');
      return reply.code(appError.statusCode).send({
        success: false,
        error: { code: appError.code, message: appError.message },
      });
    }
  };
}
