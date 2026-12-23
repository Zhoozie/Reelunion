export interface ServerConfig {
  port: number;
  host: string;
  corsOrigins: string[];
  roomEmptyTtlMs: number;
  roomMaxLifetimeMs: number;
  disconnectGraceMs: number;
  cleanupIntervalMs: number;
  chatMessageMaxLength: number;
  chatHistoryDefaultLimit: number;
  chatHistoryMaxLimit: number;
  playlistMaxItems: number;
}

function readNumber(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function readOrigins(value: string | undefined): string[] {
  const raw = value?.trim() || 'http://localhost:5173';
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function loadConfig(): ServerConfig {
  return {
    port: readNumber(process.env.PORT, 3000),
    host: process.env.HOST?.trim() || '0.0.0.0',
    corsOrigins: readOrigins(process.env.CORS_ORIGIN),
    roomEmptyTtlMs: readNumber(process.env.ROOM_EMPTY_TTL_MS, 30 * 60 * 1000),
    roomMaxLifetimeMs: readNumber(process.env.ROOM_MAX_LIFETIME_MS, 24 * 60 * 60 * 1000),
    disconnectGraceMs: readNumber(process.env.DISCONNECT_GRACE_MS, 45 * 1000),
    cleanupIntervalMs: readNumber(process.env.CLEANUP_INTERVAL_MS, 60 * 1000),
    chatMessageMaxLength: 500,
    chatHistoryDefaultLimit: 50,
    chatHistoryMaxLimit: 100,
    playlistMaxItems: 50,
  };
}
