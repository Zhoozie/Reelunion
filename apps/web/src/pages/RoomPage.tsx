import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertIcon, ArrowLeftIcon, LogoutIcon, ReelIcon, Spinner, SyncIcon } from '../components/icons';
import { AddVideoDialog } from '../components/room/AddVideoDialog';
import { ChatPanel } from '../components/room/ChatPanel';
import { ConnectionBanner } from '../components/room/ConnectionBanner';
import { InviteDialog } from '../components/room/InviteDialog';
import { MembersPanel } from '../components/room/MembersPanel';
import { RoomHeader } from '../components/room/RoomHeader';
import { RoomStage } from '../components/room/RoomStage';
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

  return (
    <div className="relative flex min-h-svh flex-col overflow-x-clip bg-[radial-gradient(120%_90%_at_50%_0%,#12203a_0%,#0a1424_45%,#050a14_100%)]">
      <div aria-hidden="true" className="cinema-grain pointer-events-none fixed inset-0 z-0" />

      <RoomHeader
        room={room}
        roomCode={roomCode}
        isHost={isHost}
        identity={identity}
        connectionStatus={connection.status}
        onNavigateHome={onNavigateHome}
        onRename={onRename}
        onRequestLeave={() => setLeaveConfirmOpen(true)}
        onOpenInvite={() => setInviteOpen(true)}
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
            className={`relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-4 pb-0 sm:px-5 ${
              connectionBannerStatus ? 'pt-2' : 'pt-[57px]'
            }`}
          >
            <div className="grid flex-1 gap-3 lg:grid-cols-[minmax(0,1fr)_268px]">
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
                onChangeVideoAt={(index) => setVideoDialog({ mode: 'replace', targetIndex: index })}
                onPlayVideo={session.selectVideo}
                onRemoveVideo={session.removeVideo}
                onNotify={onNotify}
              />

              <aside className="flex min-h-0 flex-col gap-2.5" aria-label={t('room.page.asideAria')}>
                <MembersPanel
                  members={room.members}
                  currentUserId={identity.userId}
                  maxMembers={room.maxMembers}
                />
                <ChatPanel
                  messages={room.messages}
                  currentUserId={identity.userId}
                  onSend={session.sendMessage}
                />
              </aside>
            </div>
          </main>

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

/** 房间页底部氛围条：Better Together */
function RoomFooter() {
  const { t } = useTranslation();

  return (
    <footer className="relative z-10 mt-auto flex h-7 shrink-0 items-center justify-center overflow-hidden px-4">
      <ReelIcon
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-3 left-3 h-14 w-14 text-gold-200/[0.07] sm:left-5"
      />
      <span
        aria-hidden="true"
        className="h-px w-16 bg-linear-to-r from-transparent to-gold-400/45 sm:w-24"
      />
      <span className="mx-3 font-serif text-[13px] italic tracking-wide text-gold-300/90">
        {t('room.footer.tagline')}
      </span>
      <span
        aria-hidden="true"
        className="h-px w-16 bg-linear-to-l from-transparent to-gold-400/45 sm:w-24"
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
