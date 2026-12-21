/**
 * 游客身份（IAM-01 ~ IAM-07）
 * 身份保存在 localStorage，刷新或重新访问时自动恢复。
 */

export interface GuestAvatar {
  type: 'initial';
  text: string;
}

export interface GuestIdentity {
  userId: string;
  userType: 'guest';
  nickname: string;
  avatar: GuestAvatar;
  createdAt: string;
}

export interface AvatarPalette {
  from: string;
  to: string;
}

export const NICKNAME_MIN_LENGTH = 2;
export const NICKNAME_MAX_LENGTH = 20;

const STORAGE_KEY = 'reelunion.guest.identity';
const DEFAULT_NICKNAME_PREFIX = 'ReelGuest';
const DEFAULT_AVATAR_TEXT = 'R';

const AVATAR_PALETTES: readonly AvatarPalette[] = [
  { from: '#3f82e6', to: '#1f4fae' },
  { from: '#e6a54d', to: '#b07024' },
  { from: '#3ea98d', to: '#1f6c5a' },
  { from: '#b9679a', to: '#7b3a68' },
  { from: '#cf5f52', to: '#86302a' },
];

/** 去除控制字符并合并多余空白 */
export function normalizeNickname(raw: string): string {
  const visible = Array.from(raw)
    .filter((char) => {
      const code = char.charCodeAt(0);
      return code > 0x1f && code !== 0x7f;
    })
    .join('');
  return visible.replace(/\s+/g, ' ').trim();
}

/** 校验昵称，返回错误文案；合法时返回 null */
export function validateNickname(raw: string): string | null {
  const nickname = normalizeNickname(raw);
  const length = Array.from(nickname).length;

  if (length === 0) return '昵称不能为空';
  if (length < NICKNAME_MIN_LENGTH) {
    return `昵称至少需要 ${NICKNAME_MIN_LENGTH} 个字符`;
  }
  if (length > NICKNAME_MAX_LENGTH) {
    return `昵称最多 ${NICKNAME_MAX_LENGTH} 个字符`;
  }
  return null;
}

/** 英文昵称取首字母大写，中文昵称取首个汉字，异常时使用默认字母 R */
export function getAvatarInitial(nickname: string): string {
  const first = Array.from(nickname.trim())[0];
  if (!first) return DEFAULT_AVATAR_TEXT;
  if (/[a-z]/.test(first)) return first.toUpperCase();
  if (/[A-Z]/.test(first)) return first;
  if (/[\u4e00-\u9fff]/.test(first)) return first;
  return DEFAULT_AVATAR_TEXT;
}

/** 根据昵称稳定地选取预设头像配色 */
export function getAvatarPalette(seed: string): AvatarPalette {
  let hash = 0;
  for (const char of seed) {
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0;
  }
  return AVATAR_PALETTES[hash % AVATAR_PALETTES.length];
}

function randomHex(length: number): string {
  const bytes = new Uint8Array(Math.ceil(length / 2));
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, length);
}

function createGuestIdentity(): GuestIdentity {
  const nickname = `${DEFAULT_NICKNAME_PREFIX}${Math.floor(Math.random() * 990) + 10}`;
  return {
    userId: `guest_${randomHex(8)}`,
    userType: 'guest',
    nickname,
    avatar: { type: 'initial', text: getAvatarInitial(nickname) },
    createdAt: new Date().toISOString(),
  };
}

function isGuestIdentity(value: unknown): value is GuestIdentity {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  const avatar = candidate.avatar as Record<string, unknown> | null | undefined;

  return (
    typeof candidate.userId === 'string' &&
    candidate.userId.startsWith('guest_') &&
    candidate.userType === 'guest' &&
    typeof candidate.nickname === 'string' &&
    validateNickname(candidate.nickname) === null &&
    typeof candidate.createdAt === 'string' &&
    Boolean(avatar) &&
    avatar?.type === 'initial' &&
    typeof avatar?.text === 'string'
  );
}

export function loadGuestIdentity(): GuestIdentity | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isGuestIdentity(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveGuestIdentity(identity: GuestIdentity): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(identity));
  } catch {
    // 本地存储不可用时仅保留内存态身份，不阻塞使用
  }
}

/** 读取本地身份；不存在或已损坏时自动生成新的游客身份 */
export function getOrCreateGuestIdentity(): GuestIdentity {
  const stored = loadGuestIdentity();
  if (stored) return stored;

  const identity = createGuestIdentity();
  saveGuestIdentity(identity);
  return identity;
}
