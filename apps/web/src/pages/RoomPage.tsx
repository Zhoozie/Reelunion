import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertIcon, ArrowLeftIcon, LogoutIcon, ReelIcon, Spinner, SyncIcon } from '../components/icons';
import { AddVideoDialog } from '../components/room/AddVideoDialog';
import { ConnectionBanner } from '../components/room/ConnectionBanner';
import { InviteDialog } from '../components/room/InviteDialog';
import { PlaylistRail } from '../components/room/PlaylistRail';
import { RoomHeader } from '../components/room/RoomHeader';
import { RoomSocialPanel } from '../components/room/RoomSocialPanel';
import { RoomStage } from '../components/room/RoomStage';
import { SocialRail } from '../components/room/SocialRail';
import { VideoPlaylist } from '../components/room/VideoPlaylist';
import { useConnectionStatus } from '../hooks/useConnectionStatus';
import { useRoomSession } from '../hooks/useRoomSession';
import type { RoomExitResult } from '../hooks/useRoomSession';
import { navigate } from '../hooks/useRouter';
import type { ToastType } from '../hooks/useToast';
import type { GuestIdentity } from '../lib/identity';
import type { AddVideoMode } from '../lib/room';

interface RoomPageProps {
  roomCode: string;
  identity: GuestIdentity;
  onRename: (nickname: string) => void;
  onNotify: (type: ToastType, message: string) => void;
  onNavigateHome: () => void;
}

export function RoomPage({
  roomCode,
  identity,
  onRename,
  onNotify,
  onNavigateHome,
}: RoomPageProps) {
  const { t } = useTranslation();

  const handleExited = useCallback(
    (result: RoomExitResult) => {
      navigate('/');
      if (result.closedRoom) {
        onNotify('success', t('room.toasts.roomClosed'));
      } else if (result.newHostNickname) {
        onNotify('success', t('room.toasts.hostTransferred', { name: result.newHostNickname }));
      } else if (result.roomInactive) {
        onNotify('success', t('room.toasts.roomInactive'));
      } else {
        onNotify('success', t('room.toasts.leftRoom'));
      }
    },
    [onNotify, t],
  );

  const session = useRoomSession({ roomCode, identity, onNotify, onExited: handleExited });
  const { phase, room, errorMessage } = session;

  // 网络连接状态：断线提示条 + 重连成功后刷新房间成员、聊天与播放状态
  const connection = useConnectionStatus({
    onRestore: session.refresh,
    onReconnected: (message) => onNotify('success', message),
  });
  const connectionBannerStatus =
    connection.status === 'disconnected' ||
    connection.status === 'reconnecting' ||
    connection.status === 'failed'
      ? connection.status
      : null;

  // 视频弹窗：'add' 追加新视频到列表，'replace' 替换当前视频或列表中指定视频；null 表示关闭
  const [videoDialog, setVideoDialog] = useState<{
    mode: AddVideoMode;
    targetIndex?: number;
  } | null>(null);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [clock, setClock] = useState(() => Date.now());
  const [mediaInfo, setMediaInfo] = useState({ key: '', duration: 0 });
  // 左右侧栏独立收起状态：默认均展开，收起后变为图标轨道
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);
  const [socialFocus, setSocialFocus] = useState<'members' | 'chat'>('members');
  // 右侧收起时记录已读消息数，用于计算未读角标
  const [readMessageCount, setReadMessageCount] = useState(0);

  const playback = room?.playback ?? null;
  const playbackStatus = playback?.status;
  const playbackUpdatedAt = playback?.updatedAt;
  const roomName = room?.roomName;

  useEffect(() => {
    document.title = roomName ? `${roomName} · Reelunion` : 'Reelunion';
  }, [roomName]);

  // 共享播放状态为「播放中」时本地按 250ms 推进时间显示；暂停时以服务端记录的时间为准
  useEffect(() => {
    if (playbackStatus !== 'playing') return;
    const timer = window.setInterval(() => setClock(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [playbackStatus, playbackUpdatedAt]);

  const video = room?.video ?? null;
  const isHost = Boolean(room && room.hostId === identity.userId);
  // 真实视频优先使用共享状态记录的时长，其次使用当前播放器解析到的元数据时长
  const mediaDuration =
    video && !video.isDemo && mediaInfo.key === video.url ? mediaInfo.duration : 0;
  const sharedDuration = video
    ? video.isDemo
      ? video.duration
      : playback?.duration || mediaDuration
    : 0;

  const rawTime = playback
    ? playback.currentTime +
      (playback.status === 'playing'
        ? Math.max(0, (clock - Date.parse(playback.updatedAt)) / 1000)
        : 0)
    : 0;
  const currentTime =
    sharedDuration > 0 ? Math.min(sharedDuration, Math.max(0, rawTime)) : Math.max(0, rawTime);

  const resolveDuration = (override?: number) =>
    override ?? (video && !video.isDemo && mediaDuration > 0 ? mediaDuration : undefined);

  const handleTogglePlay = (durationOverride?: number) => {
    if (!room || !isHost) return;
    const duration = resolveDuration(durationOverride);
    if (room.playback.status === 'playing') {
      session.pause(currentTime, duration);
    } else {
      session.play(currentTime, duration);
    }
  };

  const handleSeek = (time: number, durationOverride?: number) => {
    if (!room || !isHost) return;
    session.seek(time, resolveDuration(durationOverride));
  };

  const handleLeaveConfirm = () => {
    setLeaveConfirmOpen(false);
    void session.leave();
  };

  const handleCloseRoomConfirm = () => {
    setLeaveConfirmOpen(false);
    void session.closeRoom();
  };

  // 右侧收起时统计未读：仅他人发送的非系统消息（PRD 4.11.5）
  const unreadCount =
    rightCollapsed && room
      ? room.messages
          .slice(readMessageCount)
          .filter(
            (message) => message.type !== 'system' && message.userId !== identity.userId,
          ).length
      : 0;

  const handleCollapseRight = () => {
    setReadMessageCount(room?.messages.length ?? 0);
    setRightCollapsed(true);
  };

  const handleExpandRight = (focus: 'members' | 'chat') => {
    setSocialFocus(focus);
    setReadMessageCount(room?.messages.length ?? 0);
    setRightCollapsed(false);
  };

  const gridColumnsClass =
    leftCollapsed && rightCollapsed
      ? 'lg:grid-cols-[68px_minmax(0,1fr)_68px]'
      : leftCollapsed
        ? 'lg:grid-cols-[68px_minmax(0,1fr)_240px] xl:grid-cols-[68px_minmax(0,1fr)_320px]'
        : rightCollapsed
          ? 'lg:grid-cols-[220px_minmax(0,1fr)_68px] xl:grid-cols-[280px_minmax(0,1fr)_68px]'
          : 'lg:grid-cols-[220px_minmax(0,1fr)_240px] xl:grid-cols-[280px_minmax(0,1fr)_320px]';

  return (
    <div className="relative flex min-h-svh flex-col overflow-x-clip bg-[radial-gradient(120%_90%_at_50%_0%,#12203a_0%,#0a1424_45%,#050a14_100%)] lg:h-svh lg:overflow-hidden">
      <div aria-hidden="true" className="cinema-grain pointer-events-none fixed inset-0 z-0" />

      <RoomHeader
        room={room}
        roomCode={roomCode}
        identity={identity}
        connectionStatus={connection.status}
        onNavigateHome={onNavigateHome}
        onRename={onRename}
        onRequestLeave={() => setLeaveConfirmOpen(true)}
        onNotify={onNotify}
      />

      {phase === 'loading' && (
        <main className="relative z-10 flex flex-1 flex-col items-center justify-center gap-3 px-4 pt-[57px] text-cream-300">
          <Spinner className="h-7 w-7 animate-spin text-gold-300" />
          <p className="text-sm">{t('room.page.entering')}</p>
        </main>
      )}

      {phase === 'error' && (
        <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 pt-[57px]">
          <div className="flex w-full max-w-[420px] flex-col items-center gap-3 rounded-2xl border border-white/10 bg-[#0d1729]/85 px-6 py-7 text-center shadow-[0_30px_70px_-24px_rgba(0,0,0,0.92)] backdrop-blur-xl">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#ff9d8a]/30 bg-[#ff9d8a]/10 text-[#ff9d8a]">
              <AlertIcon className="h-6 w-6" />
            </span>
            <h1 className="text-lg font-bold text-white">{t('room.page.errorTitle')}</h1>
            <p role="alert" className="text-sm text-cream-300">
              {t(errorMessage ?? 'room.page.errorFallback')}
            </p>
            <div className="mt-2 flex items-center gap-2.5">
              <button
                type="button"
                onClick={session.retry}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.04] px-4 text-sm font-medium text-cream-100 transition hover:border-gold-400/40 hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
              >
                <SyncIcon className="h-4 w-4" />
                {t('common.retry')}
              </button>
              <button
                type="button"
                onClick={onNavigateHome}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-linear-to-r from-[#ffe1a6] via-[#f5bd68] to-[#e19b40] px-5 text-sm font-extrabold text-[#2a1806] shadow-[0_16px_34px_-14px_rgba(227,160,74,0.7),inset_0_1px_0_rgba(255,255,255,0.6)] transition hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-200 focus-visible:ring-offset-2 focus-visible:ring-offset-night-950 active:translate-y-0"
              >
                <ArrowLeftIcon className="h-4 w-4" />
                {t('common.backToHome')}
              </button>
            </div>
          </div>
        </main>
      )}

      {phase === 'ready' && room && playback && connectionBannerStatus && (
        <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 pt-[57px] sm:px-5">
          <ConnectionBanner status={connectionBannerStatus} onRetry={connection.retry} />
        </div>
      )}

      {phase === 'ready' && room && playback && (
        <>
          <main
            className={`relative z-10 mx-auto flex w-full max-w-[1440px] min-h-0 flex-1 flex-col px-4 pb-2 sm:px-5 lg:pb-0 2xl:max-w-[1680px] ${
              connectionBannerStatus ? 'pt-2' : 'pt-[80px] lg:pt-[68px]'
            }`}
          >
            <div
              className={`grid items-stretch gap-3 transition-[grid-template-columns] duration-[220ms] ease-in-out lg:h-full lg:min-h-0 lg:flex-1 ${gridColumnsClass}`}
            >
              {/* 左栏：播放列表 / 收起后的 Playlist 图标轨道 */}
              {leftCollapsed ? (
                <div className="order-2 flex min-h-0 flex-col items-center lg:order-1 lg:h-full">
                  <PlaylistRail
                    videos={room.videos}
                    currentVideo={video}
                    isHost={isHost}
                    onExpand={() => setLeftCollapsed(false)}
                    onAddVideo={() => setVideoDialog({ mode: 'add' })}
                  />
                </div>
              ) : (
                <div className="order-2 flex min-h-0 flex-col lg:order-1 lg:h-full">
                  <VideoPlaylist
                    videos={room.videos}
                    currentVideo={video}
                    isHost={isHost}
                    onCollapse={() => setLeftCollapsed(true)}
                    onAddVideo={() => setVideoDialog({ mode: 'add' })}
                    onChangeVideoAt={(index) =>
                      setVideoDialog({ mode: 'replace', targetIndex: index })
                    }
                    onPlayVideo={session.selectVideo}
                    onRemoveVideo={session.removeVideo}
                  />
                </div>
              )}

              {/* 中栏：播放器 + 当前视频信息卡 */}
              <div className="order-1 flex min-w-0 flex-col lg:order-2 lg:h-full lg:min-h-0">
                <RoomStage
                  room={room}
                  currentUserId={identity.userId}
                  isHost={isHost}
                  currentTime={currentTime}
                  duration={sharedDuration}
                  onMediaDuration={(duration) =>
                    setMediaInfo({ key: video?.url ?? '', duration })
                  }
                  onTogglePlay={handleTogglePlay}
                  onSeek={handleSeek}
                  onAddVideo={() => setVideoDialog({ mode: 'add' })}
                  onChangeVideo={() => setVideoDialog({ mode: 'replace' })}
                  onNotify={onNotify}
                />
              </div>

              {/* 右栏：Members & Social / 收起后的成员与聊天图标轨道 */}
              {rightCollapsed ? (
                <div className="order-3 flex min-h-0 flex-col items-center lg:order-3 lg:h-full">
                  <SocialRail
                    members={room.members}
                    currentUserId={identity.userId}
                    unreadCount={unreadCount}
                    onExpandMembers={() => handleExpandRight('members')}
                    onExpandChat={() => handleExpandRight('chat')}
                  />
                </div>
              ) : (
                <div className="order-3 flex min-h-0 flex-col lg:h-full">
                  <RoomSocialPanel
                    members={room.members}
                    maxMembers={room.maxMembers}
                    messages={room.messages}
                    currentUserId={identity.userId}
                    currentUserNickname={identity.nickname}
                    currentUserAvatar={identity.avatar.text}
                    connectionStatus={connection.status}
                    focusChat={socialFocus === 'chat'}
                    onCollapse={handleCollapseRight}
                    onInvite={() => setInviteOpen(true)}
                    onSend={session.sendMessage}
                  />
                </div>
              )}
            </div>
          </main>

          <RoomCinemaSeats />
          <RoomFooter />
        </>
      )}

      {videoDialog && room && (
        <AddVideoDialog
          isReplacing={videoDialog.mode === 'replace'}
          onClose={() => setVideoDialog(null)}
          onSubmit={(url) => session.addVideo(url, videoDialog.mode, videoDialog.targetIndex)}
        />
      )}

      {leaveConfirmOpen && room && (
        <LeaveRoomDialog
          isHost={isHost}
          hasOtherMembers={room.members.some((member) => member.userId !== identity.userId)}
          onCancel={() => setLeaveConfirmOpen(false)}
          onLeave={handleLeaveConfirm}
          onCloseRoom={handleCloseRoomConfirm}
        />
      )}

      {inviteOpen && room && <InviteDialog room={room} onClose={() => setInviteOpen(false)} />}
    </div>
  );
}

/** 房间页底部影院座椅氛围（纯装饰，位于内容与页脚之后） */
function RoomCinemaSeats() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-[112px] overflow-hidden sm:h-[132px] xl:h-[148px]"
    >
      <div className="absolute inset-x-0 bottom-0 h-[104px] bg-[radial-gradient(80%_100%_at_50%_100%,rgba(107,22,33,0.72)_0%,rgba(42,10,18,0.5)_55%,rgba(4,7,15,0)_100%)] sm:h-[124px] xl:h-[140px]" />
      <div className="absolute inset-x-[-3%] bottom-[-24px] flex gap-1.5 px-1 sm:bottom-[-28px] sm:gap-2.5 xl:bottom-[-32px]">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((index) => (
          <div
            key={index}
            className="h-[94px] flex-1 rounded-t-[46%] border-t border-[#ff9d8f]/10 bg-linear-to-b from-[#7b1c29] via-[#4c111b] to-[#24080f] shadow-[inset_0_10px_22px_rgba(255,150,150,0.1),0_-10px_24px_rgba(0,0,0,0.55)] sm:h-[112px] xl:h-[128px]"
          />
        ))}
      </div>
      <div className="absolute inset-x-0 bottom-0 h-7 bg-linear-to-t from-[#04070f] via-[#04070f]/70 to-transparent" />
    </div>
  );
}

/** 房间页底部品牌条：REELUNION · MOVIES BRING US TOGETHER */
function RoomFooter() {
  const { t } = useTranslation();

  return (
    <footer className="relative z-10 mt-auto flex h-10 shrink-0 items-center justify-center gap-3 px-4">
      <span
        aria-hidden="true"
        className="h-px w-12 bg-linear-to-r from-transparent to-gold-400/50 sm:w-24"
      />
      <span className="flex items-center gap-2">
        <ReelIcon aria-hidden="true" className="h-4 w-4 shrink-0 text-gold-400" />
        <span className="text-center text-[10px] font-semibold uppercase tracking-[0.22em] text-cream-200 sm:text-[11px]">
          {t('room.footer.brandLine')}
        </span>
      </span>
      <span
        aria-hidden="true"
        className="h-px w-12 bg-linear-to-l from-transparent to-gold-400/50 sm:w-24"
      />
    </footer>
  );
}

interface LeaveRoomDialogProps {
  isHost: boolean;
  hasOtherMembers: boolean;
  onCancel: () => void;
  onLeave: () => void;
  onCloseRoom: () => void;
}

function LeaveRoomDialog({
  isHost,
  hasOtherMembers,
  onCancel,
  onLeave,
  onCloseRoom,
}: LeaveRoomDialogProps) {
  const { t } = useTranslation();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onCancel]);

  const description = isHost
    ? hasOtherMembers
      ? t('room.leave.hostDescWithMembers')
      : t('room.leave.hostDescAlone')
    : t('room.leave.memberDesc');

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="leave-room-title"
    >
      <button
        type="button"
        aria-label={t('common.closeDialog')}
        onClick={onCancel}
        className="absolute inset-0 cursor-default bg-black/70 backdrop-blur-sm"
      />
      <div className="relative w-full max-w-[420px] rounded-2xl border border-white/10 bg-[#0d1729] p-5 shadow-[0_40px_90px_-24px_rgba(0,0,0,0.95)]">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#ff9d8a]/30 bg-[#ff9d8a]/10 text-[#ff9d8a]">
            <LogoutIcon className="h-[18px] w-[18px]" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="leave-room-title" className="text-base font-bold text-white">
              {t('room.leave.title')}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-cream-400">{description}</p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="h-9 rounded-lg px-3.5 text-sm font-medium text-cream-300 transition hover:bg-white/[0.06] hover:text-cream-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/50"
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={onLeave}
            className={
              isHost
                ? 'h-9 rounded-lg border border-white/10 bg-white/[0.04] px-4 text-sm font-semibold text-cream-100 transition hover:border-gold-400/40 hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60'
                : 'h-9 rounded-lg bg-[#c9483b] px-4 text-sm font-bold text-white shadow-[0_10px_22px_-10px_rgba(201,72,59,0.8)] transition hover:bg-[#d65a4d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9d8f] focus-visible:ring-offset-2 focus-visible:ring-offset-night-800'
            }
          >
            {t('room.leave.leaveRoom')}
          </button>
          {isHost && (
            <button
              type="button"
              onClick={onCloseRoom}
              className="h-9 rounded-lg bg-[#c9483b] px-4 text-sm font-bold text-white shadow-[0_10px_22px_-10px_rgba(201,72,59,0.8)] transition hover:bg-[#d65a4d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9d8f] focus-visible:ring-offset-2 focus-visible:ring-offset-night-800"
            >
              {t('room.leave.closeRoom')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
