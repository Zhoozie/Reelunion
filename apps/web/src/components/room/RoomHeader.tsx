import { useTranslation } from 'react-i18next';
import { copyText } from '../../lib/clipboard';
import type { GuestIdentity } from '../../lib/identity';
import type { RoomSummary } from '../../lib/room';
import type { ConnectionStatus } from '../../hooks/useConnectionStatus';
import type { ToastType } from '../../hooks/useToast';
import { CopyIcon, HomeIcon, LogoutIcon, ReelIcon, UsersIcon } from '../icons';
import { LanguageMenu } from '../LanguageMenu';
import { UserMenu } from '../UserMenu';

interface RoomHeaderProps {
  /** 房间加载完成前为 null，此时仅展示 Logo、房间号与用户菜单 */
  room: RoomSummary | null;
  roomCode: string;
  identity: GuestIdentity;
  connectionStatus: ConnectionStatus;
  onNavigateHome: () => void;
  onRename: (nickname: string) => void;
  onRequestLeave: () => void;
  onNotify: (type: ToastType, message: string) => void;
}

const CONNECTION_META: Record<
  ConnectionStatus,
  { labelKey: string; dot: string; pulse: boolean }
> = {
  connecting: { labelKey: 'room.connection.connecting', dot: 'bg-amber-400', pulse: true },
  connected: { labelKey: 'room.connection.connected', dot: 'bg-emerald-400', pulse: false },
  disconnected: { labelKey: 'room.connection.disconnected', dot: 'bg-[#ff7a6b]', pulse: true },
  reconnecting: { labelKey: 'room.connection.reconnecting', dot: 'bg-amber-400', pulse: true },
  reconnected: { labelKey: 'room.connection.connected', dot: 'bg-emerald-400', pulse: false },
  failed: { labelKey: 'room.connection.failed', dot: 'bg-[#ff7a6b]', pulse: false },
};

export function RoomHeader({
  room,
  roomCode,
  identity,
  connectionStatus,
  onNavigateHome,
  onRename,
  onRequestLeave,
  onNotify,
}: RoomHeaderProps) {
  const { t } = useTranslation();
  const connectionMeta = CONNECTION_META[connectionStatus];
  const connectionLabel = t(connectionMeta.labelKey);
  const displayCode = room ? room.roomCode : roomCode;

  const handleCopyCode = async () => {
    if (!room) return;
    const copied = await copyText(room.roomCode);
    onNotify(
      copied ? 'success' : 'error',
      copied
        ? t('room.header.codeCopied', { code: room.roomCode })
        : t('room.header.codeCopyFailed'),
    );
  };

  return (
    <header className="fixed inset-x-0 top-0 z-30">
      <div className="border-b border-white/[0.06] bg-[#070d1b]/95 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center gap-3 px-4 sm:px-5">
          <a
            href="/"
            onClick={(event) => {
              event.preventDefault();
              onNavigateHome();
            }}
            aria-label={t('room.header.homeAria')}
            className="flex shrink-0 items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
          >
            <ReelIcon className="h-7 w-7 text-gold-400 drop-shadow-[0_0_10px_rgba(242,184,102,0.35)]" />
            <span className="hidden text-xl font-extrabold tracking-tight text-white sm:inline">
              Reelunion
            </span>
          </a>

          <span aria-hidden="true" className="hidden h-5 w-px shrink-0 bg-white/10 sm:block" />

          {/* 房间标签 + 连接状态 + 房间号 + 成员数 */}
          <nav
            aria-label={t('room.header.breadcrumbAria')}
            className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2"
          >
            <button
              type="button"
              onClick={onNavigateHome}
              aria-label={t('room.header.backHome')}
              title={t('room.header.backHome')}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-cream-300 transition hover:bg-white/[0.06] hover:text-gold-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
            >
              <HomeIcon className="h-4 w-4" />
            </button>

            {room && (
              <span
                title={room.roomName}
                className="hidden h-14 min-w-0 items-center border-b-2 border-gold-400 px-1.5 text-[13px] font-semibold text-gold-100 sm:inline-flex"
              >
                <span className="max-w-[150px] truncate lg:max-w-[220px]">{room.roomName}</span>
              </span>
            )}

            <span className="ml-0.5 flex shrink-0 items-center gap-1.5">
              <span
                className={`h-2 w-2 rounded-full ${connectionMeta.dot} ${
                  connectionMeta.pulse ? 'animate-pulse' : ''
                }`}
                title={t('room.header.connectionStatus', { status: connectionLabel })}
                aria-label={t('room.header.connectionStatus', { status: connectionLabel })}
              />
              <span className="sr-only">{connectionLabel}</span>
            </span>

            <span
              className="truncate font-mono text-xs font-semibold tracking-[0.08em] text-cream-100"
              title={t('room.header.roomLabel', { code: displayCode })}
            >
              {displayCode}
            </span>
            {room && (
              <button
                type="button"
                onClick={handleCopyCode}
                aria-label={t('room.header.copyCode')}
                title={t('room.header.copyCode')}
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-cream-400 transition hover:bg-white/[0.06] hover:text-gold-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
              >
                <CopyIcon className="h-3.5 w-3.5" />
              </button>
            )}

            {room && (
              <span
                className="ml-1 hidden h-7 shrink-0 items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.04] px-2 text-[11px] tabular-nums text-cream-300 md:inline-flex"
                title={t('room.members.limitTitle', {
                  n: room.members.length,
                  max: room.maxMembers,
                })}
              >
                <UsersIcon className="h-3.5 w-3.5 text-gold-400" />
                {room.members.length}/{room.maxMembers}
              </span>
            )}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            {room && (
              <button
                type="button"
                onClick={onRequestLeave}
                aria-label={t('room.header.leaveRoom')}
                title={t('room.header.leaveRoomTitle')}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#ff7a6b]/30 bg-[#3a1218]/70 px-3 text-[11.5px] font-medium text-[#ff9d8f] transition hover:border-[#ff7a6b]/55 hover:bg-[#4a161d] hover:text-[#ffb8ad] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9d8f]/60"
              >
                <LogoutIcon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t('room.header.leaveRoom')}</span>
              </button>
            )}
            <LanguageMenu />
            <UserMenu identity={identity} onRename={onRename} onNotify={onNotify} />
          </div>
        </div>
      </div>
    </header>
  );
}
