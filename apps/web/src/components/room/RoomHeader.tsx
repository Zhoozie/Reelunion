import { copyText } from '../../lib/clipboard';
import type { GuestIdentity } from '../../lib/identity';
import type { RoomSummary } from '../../lib/room';
import type { ToastType } from '../../hooks/useToast';
import { CopyIcon, CrownIcon, HomeIcon, LinkIcon, LogoutIcon, ReelIcon } from '../icons';
import { UserMenu } from '../UserMenu';

interface RoomHeaderProps {
  /** 房间加载完成前为 null，此时仅展示 Logo、面包屑与用户菜单 */
  room: RoomSummary | null;
  roomCode: string;
  isHost: boolean;
  identity: GuestIdentity;
  onNavigateHome: () => void;
  onRename: (nickname: string) => void;
  onRequestLeave: () => void;
  onNotify: (type: ToastType, message: string) => void;
}

export function RoomHeader({
  room,
  roomCode,
  isHost,
  identity,
  onNavigateHome,
  onRename,
  onRequestLeave,
  onNotify,
}: RoomHeaderProps) {
  const inviteUrl = room ? `${window.location.origin}/room/${room.roomCode}` : '';

  const handleCopyCode = async () => {
    if (!room) return;
    const copied = await copyText(room.roomCode);
    onNotify(
      copied ? 'success' : 'error',
      copied ? `房间号已复制 · ${room.roomCode}` : '复制失败，请手动复制房间号',
    );
  };

  const handleCopyInvite = async () => {
    if (!room) return;
    const copied = await copyText(inviteUrl);
    onNotify(
      copied ? 'success' : 'error',
      copied ? '邀请链接已复制' : '复制失败，请手动复制邀请链接',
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
            aria-label="Reelunion 首页"
            className="flex shrink-0 items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
          >
            <ReelIcon className="h-7 w-7 text-gold-400 drop-shadow-[0_0_10px_rgba(242,184,102,0.35)]" />
            <span className="hidden text-xl font-extrabold tracking-tight text-white sm:inline">
              Reelunion
            </span>
          </a>

          <span aria-hidden="true" className="hidden h-5 w-px shrink-0 bg-white/10 sm:block" />

          {/* 面包屑：首页 / 房间名 / Room 房间号 */}
          <nav
            aria-label="房间路径"
            className="flex min-w-0 flex-1 items-center gap-2 text-xs sm:text-[13px]"
          >
            <button
              type="button"
              onClick={onNavigateHome}
              aria-label="返回首页"
              title="返回首页"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-cream-300 transition hover:bg-white/[0.06] hover:text-gold-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
            >
              <HomeIcon className="h-4 w-4" />
            </button>
            <span aria-hidden="true" className="text-cream-500">
              /
            </span>
            {room && (
              <>
                <span className="hidden min-w-0 max-w-[160px] truncate text-cream-300 md:inline">
                  {room.roomName}
                </span>
                <span aria-hidden="true" className="hidden text-cream-500 md:inline">
                  /
                </span>
              </>
            )}
            <span className="truncate font-medium text-cream-100">
              Room {room ? room.roomCode : roomCode}
            </span>
            {room && (
              <button
                type="button"
                onClick={handleCopyCode}
                aria-label="复制房间号"
                title="复制房间号"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-cream-400 transition hover:bg-white/[0.06] hover:text-gold-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
              >
                <CopyIcon className="h-3.5 w-3.5" />
              </button>
            )}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            {room && (
              <>
                <button
                  type="button"
                  onClick={handleCopyInvite}
                  aria-label="Invite"
                  title="复制邀请链接"
                  className="inline-flex h-7 items-center gap-1.5 rounded-full border border-gold-400/50 bg-gold-400/10 px-2.5 text-[11px] font-semibold text-gold-100 transition hover:border-gold-300/70 hover:bg-gold-400/20 hover:text-gold-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
                >
                  <LinkIcon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Invite</span>
                </button>
                <button
                  type="button"
                  onClick={onRequestLeave}
                  aria-label="Leave Room"
                  title="退出房间"
                  className="inline-flex h-7 items-center gap-1.5 rounded-full border border-[#ff7a6b]/30 bg-[#3a1218]/70 px-2.5 text-[11px] font-medium text-[#ff9d8f] transition hover:border-[#ff7a6b]/55 hover:bg-[#4a161d] hover:text-[#ffb8ad] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9d8f]/60"
                >
                  <LogoutIcon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Leave Room</span>
                </button>
                {isHost && (
                  <span
                    className="hidden h-7 items-center gap-1 rounded-full border border-gold-400/40 bg-gold-400/15 px-2.5 text-[11px] font-semibold text-gold-200 sm:inline-flex"
                    title="你是本房间的房主"
                  >
                    <CrownIcon className="h-3.5 w-3.5" />
                    Host
                  </span>
                )}
              </>
            )}
            <UserMenu identity={identity} onRename={onRename} onNotify={onNotify} />
          </div>
        </div>
      </div>
    </header>
  );
}
