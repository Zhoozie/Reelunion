import type { Socket } from 'socket.io';
import type { UserService } from '../modules/user/user.service.js';
import { extractBearerToken } from '../plugins/auth.js';
import type { GuestUser } from '../types/domain.js';

interface SocketData {
  user?: GuestUser;
}

export function getSocketUser(socket: Socket): GuestUser {
  const user = (socket.data as SocketData).user;
  if (!user) {
    throw new Error('UNAUTHORIZED');
  }
  return user;
}

export function getSocketUserOrNull(socket: Socket): GuestUser | null {
  return (socket.data as SocketData).user ?? null;
}

/** Socket.IO 握手鉴权：从 handshake.auth.token 或 Authorization 头验证游客 Token */
export function createSocketAuthMiddleware(userService: UserService) {
  return (socket: Socket, next: (error?: Error) => void): void => {
    try {
      const auth = socket.handshake.auth as { token?: unknown } | undefined;
      const authToken = typeof auth?.token === 'string' ? auth.token : undefined;
      const headerToken = extractBearerToken(socket.handshake.headers.authorization);
      const token = authToken?.trim() || headerToken;
      const user = userService.authenticateToken(token);
      (socket.data as SocketData).user = user;
      next();
    } catch {
      next(new Error('UNAUTHORIZED'));
    }
  };
}
