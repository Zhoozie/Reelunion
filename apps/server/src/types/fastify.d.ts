import type { GuestUser } from './domain.js';

declare module 'fastify' {
  interface FastifyRequest {
    user?: GuestUser;
  }
}
