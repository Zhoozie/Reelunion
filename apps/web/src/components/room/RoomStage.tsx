import { useEffect, useRef, useState } from 'react';
import type { ToastType } from '../../hooks/useToast';
import type { RoomSummary } from '../../lib/room';
import { VideoInfo } from './VideoInfo';
import { VideoPlayer } from './VideoPlayer';
import { VideoPlaylist } from './VideoPlaylist';

/** 左侧内容区的房间状态：未添加视频 / 视频加载中 / 可播放 / 加载失败 */
export type StageStatus = 'waiting' | 'loading' | 'ready' | 'error';

/** 播放同步状态：未开始 / 同步中 / 已同步 / 进度偏移 / 加载失败 */
export type SyncState = 'idle' | 'syncing' | 'synced' | 'drift' | 'failed';

interface RoomStageProps {
  room: RoomSummary;
  currentUserId: string;
  isHost: boolean;
  /** 当前共享播放进度（秒） */
  currentTime: number;
  /** 共享播放状态记录的视频时长（秒），未知时为 0 */
  duration: number;
  onMediaDuration: (duration: number) => void;
  onTogglePlay: (duration?: number) => void;
  onSeek: (time: number, duration?: number) => void;
  /** 打开「添加视频」弹窗（追加到播放列表） */
  onAddVideo: () => void;
  /** 打开「更换视频」弹窗（替换当前视频） */
  onChangeVideo: () => void;
  /** 打开「更换视频」弹窗（替换播放列表中指定视频） */
  onChangeVideoAt: (index: number) => void;
  /** 切换播放列表中指定视频 */
  onPlayVideo: (index: number) => void;
  /** 移除播放列表中指定视频 */
  onRemoveVideo: (index: number) => void;
  onNotify: (type: ToastType, message: string) => void;
}

interface MediaState {
  key: string;
  status: 'loading' | 'ready' | 'error';
  duration: number;
}

interface DriftState {
  key: string;
  drift: boolean;
}

/** 本地播放器与共享进度的偏差超过该阈值时提示重新同步（秒） */
const DRIFT_THRESHOLD_SECONDS = 2;

/**
 * 观影房间左侧内容区域：作为一个整体组件跟随房间状态切换
 * （等待添加视频 / 加载中 / 可播放 / 加载失败），顶部导航与右侧成员聊天保持固定。
 */
export function RoomStage({
  room,
  currentUserId,
  isHost,
  currentTime,
  duration,
  onMediaDuration,
  onTogglePlay,
  onSeek,
  onAddVideo,
  onChangeVideo,
  onChangeVideoAt,
  onPlayVideo,
  onRemoveVideo,
  onNotify,
}: RoomStageProps) {
  const { video, playback } = room;
  const isDemo = Boolean(video?.isDemo);
  const playing = playback.status === 'playing';

  const videoRef = useRef<HTMLVideoElement>(null);
  const playbackRef = useRef(playback);
  const [retryToken, setRetryToken] = useState(0);
  const [syncSignal, setSyncSignal] = useState(0);
  const [mediaState, setMediaState] = useState<MediaState>({
    key: '',
    status: 'loading',
    duration: 0,
  });
  const [driftState, setDriftState] = useState<DriftState>({ key: '', drift: false });

  // 轮询偏差时读取最新的共享播放状态，避免因 currentTime 高频变化重启定时器
  useEffect(() => {
    playbackRef.current = playback;
  });

  const mediaKey = video && !isDemo ? `${video.url}#${retryToken}` : '';
  const activeMedia: MediaState =
    mediaState.key === mediaKey ? mediaState : { key: mediaKey, status: 'loading', duration: 0 };

  const status: StageStatus = !video ? 'waiting' : isDemo ? 'ready' : activeMedia.status;
  const drift = driftState.key === mediaKey && driftState.drift;
  const syncState: SyncState =
    status === 'waiting'
      ? 'idle'
      : status === 'loading'
        ? 'syncing'
        : status === 'error'
          ? 'failed'
          : drift
            ? 'drift'
            : 'synced';

  const onlineCount = room.members.filter((member) => member.status === 'online').length;
  const addedByName = video
    ? video.addedBy === currentUserId
      ? 'You'
      : (room.members.find((member) => member.userId === video.addedBy)?.nickname ?? 'Host')
    : '';
  const infoDuration = video
    ? video.isDemo
      ? video.duration
      : duration > 0
        ? duration
        : activeMedia.duration
    : 0;

  const getExpectedTime = () => {
    const latest = playbackRef.current;
    const elapsed =
      latest.status === 'playing'
        ? Math.max(0, (Date.now() - Date.parse(latest.updatedAt)) / 1000)
        : 0;
    return latest.currentTime + elapsed;
  };

  // 真实视频：共享播放状态变化时校准本地播放器（播放 / 暂停 / 进度）
  useEffect(() => {
    const element = videoRef.current;
    if (!element || !video || isDemo) return;

    const elapsed =
      playback.status === 'playing'
        ? Math.max(0, (Date.now() - Date.parse(playback.updatedAt)) / 1000)
        : 0;
    const target = playback.currentTime + elapsed;

    if (element.readyState >= 1 && Number.isFinite(target) && Math.abs(element.currentTime - target) > 1) {
      try {
        element.currentTime = target;
      } catch {
        // 元数据尚未就绪时忽略跳转
      }
    }

    if (playback.status === 'playing') {
      void element.play().catch(() => {
        // 浏览器可能拦截自动播放，由房主再次操作即可
      });
    } else {
      element.pause();
    }
  }, [video, isDemo, playback.status, playback.updatedAt, playback.currentTime, mediaKey, syncSignal]);

  // 真实视频：定时检测本地进度是否偏离共享进度，用于「Synced / Out of sync」状态展示
  useEffect(() => {
    if (status !== 'ready' || isDemo) return;
    const timer = window.setInterval(() => {
      const element = videoRef.current;
      if (!element || element.readyState < 2 || element.seeking) return;
      const nextDrift = Math.abs(element.currentTime - getExpectedTime()) > DRIFT_THRESHOLD_SECONDS;
      setDriftState((prev) =>
        prev.key === mediaKey && prev.drift === nextDrift
          ? prev
          : { key: mediaKey, drift: nextDrift },
      );
    }, 1000);
    return () => window.clearInterval(timer);
  }, [status, isDemo, mediaKey]);

  const calibrateLocalPlayer = () => {
    const element = videoRef.current;
    if (!element || !video || isDemo) return;
    const target = getExpectedTime();
    if (element.readyState >= 1 && Number.isFinite(target)) {
      try {
        element.currentTime = target;
      } catch {
        // 忽略跳转失败
      }
    }
    if (playback.status === 'playing') {
      void element.play().catch(() => undefined);
    } else {
      element.pause();
    }
    setDriftState({ key: mediaKey, drift: false });
  };

  const handleLoadedMetadata = (element: HTMLVideoElement) => {
    const metaDuration = Number.isFinite(element.duration) ? element.duration : 0;
    setMediaState({ key: mediaKey, status: 'ready', duration: metaDuration });
    if (metaDuration > 0) onMediaDuration(metaDuration);

    const target = getExpectedTime();
    if (Number.isFinite(target)) {
      try {
        element.currentTime = target;
      } catch {
        // 忽略跳转失败
      }
    }
    if (playback.status === 'playing') {
      void element.play().catch(() => undefined);
    }
  };

  const handleMediaStatus = (next: 'loading' | 'ready' | 'error') => {
    setMediaState((prev) => {
      if (prev.key === mediaKey && prev.status === next) return prev;
      return { key: mediaKey, status: next, duration: prev.key === mediaKey ? prev.duration : 0 };
    });
  };

  const handleRetry = () => {
    const nextKey = `${video?.url ?? ''}#${retryToken + 1}`;
    setMediaState({ key: nextKey, status: 'loading', duration: 0 });
    setDriftState({ key: nextKey, drift: false });
    setRetryToken((token) => token + 1);
  };

  const handleSync = () => {
    calibrateLocalPlayer();
    setSyncSignal((value) => value + 1);
    onNotify('success', '已同步到最新播放进度');
  };

  const handleTogglePlay = () => {
    if (!video || !isHost) return;
    onTogglePlay(isDemo ? undefined : activeMedia.duration || undefined);
  };

  const handleSeek = (value: number) => {
    if (!video || !isHost) return;
    onSeek(value, isDemo ? undefined : activeMedia.duration || undefined);
  };

  return (
    <section
      className="flex min-w-0 flex-col gap-1"
      aria-label="视频播放区"
      data-stage-status={status}
      data-sync-state={syncState}
    >
      <VideoPlayer
        video={video}
        playback={playback}
        currentTime={currentTime}
        duration={duration}
        mediaDuration={isDemo ? 0 : activeMedia.duration}
        mediaKey={mediaKey}
        status={status}
        syncState={syncState}
        memberCount={onlineCount}
        isHost={isHost}
        videoRef={videoRef}
        onTogglePlay={handleTogglePlay}
        onSeek={handleSeek}
        onSync={handleSync}
        onRetry={handleRetry}
        onAddVideo={onAddVideo}
        onChangeVideo={onChangeVideo}
        onLoadedMetadata={handleLoadedMetadata}
        onMediaStatus={handleMediaStatus}
      />
      <VideoInfo
        video={video}
        durationSeconds={infoDuration}
        addedByName={addedByName}
        syncState={syncState}
        isHost={isHost}
        onSync={handleSync}
        onChangeVideo={onChangeVideo}
      />
      <VideoPlaylist
        videos={room.videos}
        currentVideo={video}
        members={room.members}
        currentUserId={currentUserId}
        isHost={isHost}
        currentTime={currentTime}
        totalDuration={infoDuration}
        playing={playing}
        onAddVideo={onAddVideo}
        onChangeVideoAt={onChangeVideoAt}
        onPlayVideo={onPlayVideo}
        onRemoveVideo={onRemoveVideo}
      />
    </section>
  );
}
