import type { UserStore } from '../../stores/user.store.js';
import type { GuestUser } from '../../types/domain.js';
import { AppError } from '../../utils/errors.js';
import { createId, createToken } from '../../utils/id.js';
import { nowMs } from '../../utils/time.js';

export interface GuestSession {
  user: GuestUser;
  token: string;
}

export class UserService {
  constructor(private readonly userStore: UserStore) {}

  createGuest(input: { nickname?: string; avatar?: string }): GuestSession {
    const nickname = input.nickname?.trim() || `Guest${Math.floor(1000 + Math.random() * 9000)}`;
    const avatar = input.avatar?.trim() || nickname.slice(0, 1).toUpperCase();
    const user: GuestUser = {
      userId: createId('user'),
      nickname,
      avatar,
      createdAt: nowMs(),
    };
    const token = createToken('guest');
    this.userStore.saveUser(user);
    this.userStore.saveToken(token, user.userId);
    return { user, token };
  }

  authenticateToken(token: string | undefined): GuestUser {
    if (!token) {
      throw new AppError('UNAUTHORIZED', 'Missing guest session token');
    }
    const userId = this.userStore.getUserIdByToken(token);
    if (!userId) {
      throw new AppError('UNAUTHORIZED', 'Invalid or expired guest session token');
    }
    const user = this.userStore.getUser(userId);
    if (!user) {
      throw new AppError('USER_NOT_FOUND', 'Guest user not found');
    }
    return user;
  }

  getMe(userId: string): GuestUser {
    const user = this.userStore.getUser(userId);
    if (!user) throw new AppError('USER_NOT_FOUND', 'Guest user not found');
    return user;
  }

  updateMe(
    userId: string,
    patch: { nickname?: string; avatar?: string },
  ): GuestUser {
    const user = this.userStore.getUser(userId);
    if (!user) throw new AppError('USER_NOT_FOUND', 'Guest user not found');
    const updated = this.userStore.updateUser(userId, patch);
    if (!updated) throw new AppError('USER_NOT_FOUND', 'Guest user not found');
    return updated;
  }
}
