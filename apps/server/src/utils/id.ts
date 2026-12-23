import { randomBytes, randomUUID } from 'node:crypto';

export function createId(prefix: string): string {
  return `${prefix}_${randomUUID()}`;
}

export function createToken(prefix = 'guest'): string {
  return `${prefix}_${randomBytes(24).toString('hex')}`;
}
