import type { GuestUser } from '../types/domain.js';

/** 内存用户与游客会话 Token Store（V0.1 单实例内存存储） */
export class UserStore {
  private readonly users = new Map<string, GuestUser>();
  private readonly tokens = new Map<string, string>();

  saveUser(user: GuestUser): GuestUser {
    this.users.set(user.userId, user);
    return user;
  }

  getUser(userId: string): GuestUser | undefined {
    return this.users.get(userId);
  }

  saveToken(token: string, userId: string): void {
    this.tokens.set(token, userId);
  }

  getUserIdByToken(token: string): string | undefined {
    return this.tokens.get(token);
  }

  revokeToken(token: string): void {
    this.tokens.delete(token);
  }

  updateUser(userId: string, patch: Partial<Pick<GuestUser, 'nickname' | 'avatar'>>): GuestUser | undefined {
    const user = this.users.get(userId);
    if (!user) return undefined;
    // 原地更新，保证已建立 Socket 连接持有的 user 引用也能读取到最新昵称/头像
    Object.assign(user, patch);
    return user;
  }

  listUsers(): GuestUser[] {
    return [...this.users.values()];
  }
}
