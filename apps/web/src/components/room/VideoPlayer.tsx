import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import type { PlaybackState, RoomVideo } from '../../lib/room';
import type { StageStatus, SyncState } from './RoomStage';
import { PlaybackControls } from './PlaybackControls';
import type { FitMode } from './PlaybackControls';
import {
  AlertIcon,
  ChevronDownIcon,
  FilmIcon,
  PlayIcon,
  PlusIcon,
  Spinner,
  SyncIcon,
} from '../icons';

interface VideoPlayerProps {
  video: RoomVideo | null;
  playback: PlaybackState;
  currentTime: number;
  /** 共享播放状态记录的视频时长（秒） */
  duration: number;
  /** 真实视频解析到的元数据时长（秒），演示视频为 0 */
  mediaDuration: number;
  mediaKey: string;
  status: StageStatus;
  syncState: SyncState;
  /** 在线成员数，用于左上角同步状态展示 */
  memberCount: number;
  isHost: boolean;
  videoRef: RefObject<HTMLVideoElement | null>;
  onTogglePlay: () => void;
  onSeek: (value: number) => void;
  onSync: () => void;
  onRetry: () => void;
  /** 添加新视频（追加到视频列表） */
  onAddVideo: () => void;
  /** 更换当前视频（替换当前视频） */
  onChangeVideo: () => void;
  onLoadedMetadata: (element: HTMLVideoElement) => void;
  onMediaStatus: (status: 'loading' | 'ready' | 'error') => void;
}

const VOLUME_STORAGE_KEY = 'reelunion.player.volume';

interface AudioPrefs {
  volume: number;
  muted: boolean;
}

/** 读取当前浏览器会话中记住的本地音量设置（PRD 4.8.3） */
function readAudioPrefs(): AudioPrefs {
  try {
    const raw = sessionStorage.getItem(VOLUME_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AudioPrefs>;
      const volume =
        typeof parsed.volume === 'number' ? Math.min(1, Math.max(0, parsed.volume)) : 1;
      return { volume, muted: Boolean(parsed.muted) };
    }
  } catch {
    // 读取失败时使用默认音量
  }
  return { volume: 1, muted: false };
}

/**
 * 视频播放器：视频画面（含等待 / 加载 / 错误状态）、同步状态与画质入口、
 * 中央播放按钮，以及底部 PlaybackControls 控制栏。
 */
export function VideoPlayer({
  video,
  playback,
  currentTime,
  duration,
  mediaDuration,
  mediaKey,
  status,
  syncState,
  memberCount,
  isHost,
  videoRef,
  onTogglePlay,
  onSeek,
  onSync,
  onRetry,
  onAddVideo,
  onChangeVideo,
  onLoadedMetadata,
  onMediaStatus,
}: VideoPlayerProps) {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const [audio, setAudio] = useState<AudioPrefs>(readAudioPrefs);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [fitMode, setFitMode] = useState<FitMode>('contain');
  const [pipActive, setPipActive] = useState(false);

  const isDemo = Boolean(video?.isDemo);
  const playing = playback.status === 'playing';
  // 元数据已加载后再次进入 loading 视为缓冲（保留视频画面），否则为首次加载
  const buffering = status === 'loading' && mediaDuration > 0;
  const totalDuration = duration > 0 ? duration : mediaDuration;
  const pipSupported = Boolean(
    video && !isDemo && typeof document !== 'undefined' && document.pictureInPictureEnabled,
  );
  const memberLabel = t('room.player.members', { count: memberCount });

  // 监听全屏状态变化
  useEffect(() => {
    const handleFullscreenChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // 监听画中画状态变化
  useEffect(() => {
    const handleEnterPip = () => setPipActive(true);
    const handleLeavePip = () => setPipActive(false);
    document.addEventListener('enterpictureinpicture', handleEnterPip);
    document.addEventListener('leavepictureinpicture', handleLeavePip);
    return () => {
      document.removeEventListener('enterpictureinpicture', handleEnterPip);
      document.removeEventListener('leavepictureinpicture', handleLeavePip);
    };
  }, []);

  // 记住当前浏览器会话中的音量设置
  useEffect(() => {
    try {
      sessionStorage.setItem(VOLUME_STORAGE_KEY, JSON.stringify(audio));
    } catch {
      // 忽略存储写入失败
    }
  }, [audio]);

  // 本地音量与静音仅作用于当前播放器，不同步给其他成员
  useEffect(() => {
    const element = videoRef.current;
    if (!element) return;
    element.volume = audio.volume;
    element.muted = audio.muted;
  }, [audio, mediaKey, videoRef]);

  // 本地播放速度仅作用于当前播放器
  useEffect(() => {
    const element = videoRef.current;
    if (element) element.playbackRate = playbackRate;
  }, [playbackRate, mediaKey, videoRef]);

  const handleVolumeChange = (value: number) => {
    setAudio((prev) => ({ volume: value, muted: value > 0 ? false : prev.muted }));
  };

  const handleToggleMute = () => {
    setAudio((prev) => {
      if (prev.muted || prev.volume === 0) {
        return { volume: prev.volume === 0 ? 0.5 : prev.volume, muted: false };
      }
      return { ...prev, muted: true };
    });
  };

  const handleRewind10 = () => {
    if (!isHost) return;
    onSeek(Math.max(0, currentTime - 10));
  };

  const handleForward10 = () => {
    if (!isHost) return;
    const target = currentTime + 10;
    onSeek(totalDuration > 0 ? Math.min(totalDuration, target) : target);
  };

  const toggleFullscreen = () => {
    const container = containerRef.current;
    if (!container) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
    } else {
      void container.requestFullscreen().catch(() => undefined);
    }
  };

  const togglePip = () => {
    const element = videoRef.current;
    if (!element || !pipSupported) return;
    if (document.pictureInPictureElement) {
      void document.exitPictureInPicture().catch(() => undefined);
    } else {
      void element.requestPictureInPicture().catch(() => undefined);
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative aspect-video w-full overflow-hidden rounded-xl border border-white/[0.08] bg-black/70 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.9)] lg:aspect-[2.6/1]"
    >
      {/* 视频画面：按房间状态切换 */}
      {status === 'waiting' || video === null ? (
        <WaitingState isHost={isHost} onOpenAddVideo={onAddVideo} />
      ) : isDemo ? (
        <DemoScene />
      ) : (
        <>
          <video
            key={mediaKey}
            ref={videoRef}
            src={video.url}
            playsInline
            preload="metadata"
            className={`absolute inset-0 h-full w-full bg-black ${
              fitMode === 'cover' ? 'object-cover' : 'object-contain'
            }`}
            onLoadedMetadata={(event) => onLoadedMetadata(event.currentTarget)}
            onCanPlay={() => onMediaStatus('ready')}
            onPlaying={() => onMediaStatus('ready')}
            onWaiting={() => onMediaStatus('loading')}
            onError={() => onMediaStatus('error')}
          />

          {/* Video Loading：中央加载动画 + 视频名称 + Loading Video...（不显示错误信息） */}
          {status === 'loading' && !buffering && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/55 px-6 text-center">
              <Spinner className="h-9 w-9 animate-spin text-gold-300" />
              <div className="min-w-0 max-w-[420px]">
                <p className="truncate text-sm font-bold text-white">{video.title}</p>
                <p className="mt-0.5 text-xs text-cream-300">{t('room.player.loadingVideo')}</p>
              </div>
            </div>
          )}

          {/* Video Buffering：保留视频画面，仅显示中央小型加载动画 */}
          {buffering && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="flex items-center gap-2 rounded-full border border-white/10 bg-black/65 px-3.5 py-1.5 text-[11.5px] text-cream-100 backdrop-blur">
                <Spinner className="h-3.5 w-3.5 animate-spin text-gold-300" />
                {t('room.player.buffering')}
              </div>
            </div>
          )}

          {/* Video Load Failed：Video unavailable + 简短原因 + Retry + Change Video 入口 */}
          {status === 'error' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-black/75 px-6 text-center">
              <AlertIcon className="h-8 w-8 text-[#ff9d8a]" />
              <p className="text-sm font-bold text-white">{t('room.player.unavailable')}</p>
              <p className="max-w-[360px] text-xs leading-relaxed text-cream-300">
                {t('room.player.unavailableDesc')}
              </p>
              <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-gold-400/40 bg-gold-400/10 px-4 text-xs font-semibold text-gold-100 transition hover:bg-gold-400/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
                >
                  <SyncIcon className="h-3.5 w-3.5" />
                  {t('common.retry')}
                </button>
                {isHost && (
                  <button
                    type="button"
                    onClick={onChangeVideo}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.04] px-4 text-xs font-medium text-cream-100 transition hover:border-gold-400/40 hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
                  >
                    <FilmIcon className="h-3.5 w-3.5" />
                    {t('room.player.changeVideo')}
                  </button>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* 左上角同步状态 + 右上角画质入口（画质选择 V0.1 暂不实现） */}
      {video !== null && status !== 'waiting' && (
        <>
          {syncState === 'drift' ? (
            isHost ? (
              <button
                type="button"
                onClick={onSync}
                title={t('room.player.syncToLatest')}
                className="absolute left-3 top-3 inline-flex h-6 items-center gap-1.5 rounded-full border border-amber-400/35 bg-black/55 px-2.5 text-[10.5px] font-semibold text-amber-200 backdrop-blur transition hover:bg-amber-400/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                {t('room.player.outOfSync', { members: memberLabel })}
              </button>
            ) : (
              <span className="absolute left-3 top-3 inline-flex h-6 items-center gap-1.5 rounded-full border border-amber-400/35 bg-black/55 px-2.5 text-[10.5px] font-semibold text-amber-200 backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                {t('room.player.outOfSync', { members: memberLabel })}
              </span>
            )
          ) : (
            <span
              className={`absolute left-3 top-3 inline-flex h-6 items-center gap-1.5 rounded-full border px-2.5 text-[10.5px] font-semibold backdrop-blur ${
                syncState === 'failed'
                  ? 'border-[#ff7a6b]/30 bg-black/50 text-[#ff9d8f]'
                  : 'border-emerald-400/20 bg-black/45 text-white/90'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  syncState === 'failed'
                    ? 'bg-[#ff7a6b]'
                    : syncState === 'syncing'
                      ? 'animate-pulse bg-gold-300'
                      : 'bg-emerald-400'
                }`}
              />
              {syncState === 'failed'
                ? t('room.player.loadFailed')
                : syncState === 'syncing'
                  ? t('room.player.syncing')
                  : t('room.player.inSync')}
              {' · '}
              {memberLabel}
            </span>
          )}

          <button
            type="button"
            disabled
            aria-label={t('room.player.quality')}
            title={t('room.player.qualityTitle')}
            className="absolute right-3 top-3 inline-flex h-6 cursor-not-allowed items-center gap-1 rounded-full border border-white/15 bg-black/45 px-2.5 text-[10.5px] font-semibold text-white/85 backdrop-blur"
          >
            1080p
            <ChevronDownIcon className="h-3 w-3 opacity-70" />
          </button>
        </>
      )}

      {/* 中央播放按钮：暂停且视频可播放时展示 */}
      {video !== null && status === 'ready' && !playing && (
        <button
          type="button"
          onClick={onTogglePlay}
          disabled={!isHost}
          aria-label={t('room.player.play')}
          title={isHost ? t('room.player.play') : t('room.player.hostOnlyPlay')}
          className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/45 text-white shadow-[0_10px_30px_-8px_rgba(0,0,0,0.85),0_0_24px_-6px_rgba(242,184,102,0.35)] backdrop-blur-sm transition hover:scale-105 hover:border-gold-300/70 hover:bg-black/60 hover:text-gold-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-300/70 disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:scale-100 disabled:hover:border-white/25 disabled:hover:bg-black/45 disabled:hover:text-white"
        >
          <PlayIcon className="ml-1 h-6 w-6" />
        </button>
      )}

      {/* 底部播放控制栏 */}
      {video !== null && (
        <PlaybackControls
          video={video}
          playing={playing}
          currentTime={currentTime}
          totalDuration={totalDuration}
          isHost={isHost}
          volume={audio.volume}
          muted={audio.muted}
          onVolumeChange={handleVolumeChange}
          onToggleMute={handleToggleMute}
          onTogglePlay={onTogglePlay}
          onSeek={onSeek}
          onRewind10={handleRewind10}
          onForward10={handleForward10}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          pipSupported={pipSupported}
          pipActive={pipActive}
          onTogglePip={togglePip}
          playbackRate={playbackRate}
          fitMode={fitMode}
          onPlaybackRateChange={setPlaybackRate}
          onFitModeChange={setFitMode}
        />
      )}
    </div>
  );
}

/** 尚未添加视频时的等待状态（PRD 4.5.5） */
function WaitingState({
  isHost,
  onOpenAddVideo,
}: {
  isHost: boolean;
  onOpenAddVideo: () => void;
}) {
  const { t } = useTranslation();

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[radial-gradient(90%_80%_at_50%_35%,#1b3055_0%,#0c1730_55%,#060b16_100%)] px-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-gold-400/30 bg-gold-400/10 text-gold-300">
        <FilmIcon className="h-7 w-7" />
      </div>
      <div>
        <p className="text-base font-bold text-white">{t('room.player.waitingTitle')}</p>
        <p className="mt-1 text-xs text-cream-400">{t('room.player.waitingDesc')}</p>
      </div>
      {isHost ? (
        <button
          type="button"
          onClick={onOpenAddVideo}
          className="mt-1 inline-flex h-10 items-center gap-2 rounded-xl bg-linear-to-r from-[#ffe1a6] via-[#f5bd68] to-[#e19b40] px-5 text-sm font-extrabold text-[#2a1806] shadow-[0_16px_34px_-14px_rgba(227,160,74,0.7),inset_0_1px_0_rgba(255,255,255,0.6)] transition hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-200 focus-visible:ring-offset-2 focus-visible:ring-offset-night-950 active:translate-y-0"
        >
          <PlusIcon className="h-4 w-4" />
          {t('room.player.addVideo')}
        </button>
      ) : (
        <p className="text-[11px] text-cream-500">{t('room.player.waitingMemberHint')}</p>
      )}
    </div>
  );
}

const DEMO_STARS = [
  [64, 48, 1.4],
  [128, 96, 1],
  [190, 40, 1.6],
  [246, 120, 1.1],
  [312, 66, 1.3],
  [372, 108, 0.9],
  [612, 58, 1.2],
  [668, 124, 1.5],
  [742, 82, 1],
  [806, 44, 1.4],
  [858, 132, 1.1],
  [902, 70, 1.3],
  [96, 168, 0.9],
  [520, 42, 1.1],
  [430, 92, 1],
  [576, 148, 0.8],
] as const;

/** 内置演示视频画面（Frozen 主题的夜景城堡），用于无真实视频源时体验同步播放 */
function DemoScene() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#0a1230]">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 960 440"
        preserveAspectRatio="xMidYMid slice"
        role="presentation"
      >
        <defs>
          <linearGradient id="demo-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#141c4a" />
            <stop offset="0.42" stopColor="#2c3a86" />
            <stop offset="0.7" stopColor="#7a5a9e" />
            <stop offset="0.86" stopColor="#e0956a" />
            <stop offset="1" stopColor="#f3b77e" />
          </linearGradient>
          <radialGradient id="demo-moon" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#dfe9ff" stopOpacity="0.85" />
            <stop offset="0.4" stopColor="#aebef2" stopOpacity="0.35" />
            <stop offset="1" stopColor="#aebef2" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="demo-water" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3d3f86" />
            <stop offset="0.5" stopColor="#1a2352" />
            <stop offset="1" stopColor="#0a1030" />
          </linearGradient>
          <linearGradient id="demo-castle" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3b4694" />
            <stop offset="1" stopColor="#141a45" />
          </linearGradient>
          <linearGradient id="demo-hill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#131b44" />
            <stop offset="1" stopColor="#070b1e" />
          </linearGradient>
          <clipPath id="demo-water-clip">
            <rect x="0" y="352" width="960" height="88" />
          </clipPath>
        </defs>

        <rect width="960" height="440" fill="url(#demo-sky)" />
        <circle cx="720" cy="96" r="120" fill="url(#demo-moon)" />
        <circle cx="720" cy="96" r="26" fill="#eef3ff" opacity="0.9" />
        {DEMO_STARS.map(([x, y, r], index) => (
          <circle
            key={index}
            cx={x}
            cy={y}
            r={r}
            fill="#f4f7ff"
            opacity={0.55 + (index % 3) * 0.15}
          />
        ))}

        {/* 远山 */}
        <path
          d="M0 322 C 110 286 190 300 280 316 C 360 330 430 290 520 300 C 610 310 690 286 780 302 C 850 314 910 306 960 296 V 352 H 0 Z"
          fill="#232a66"
          opacity="0.85"
        />

        {/* 城堡剪影 */}
        <g id="demo-castle">
          <rect x="398" y="262" width="164" height="92" fill="url(#demo-castle)" />
          <rect x="386" y="212" width="36" height="142" fill="url(#demo-castle)" />
          <path d="M386 212 404 148 422 212 Z" fill="#2c367a" />
          <rect x="538" y="212" width="36" height="142" fill="url(#demo-castle)" />
          <path d="M538 212 556 148 574 212 Z" fill="#2c367a" />
          <rect x="442" y="178" width="76" height="176" fill="url(#demo-castle)" />
          <path d="M442 178 480 84 518 178 Z" fill="#333e88" />
          <path d="M480 84 V 58" stroke="#c9d4ff" strokeWidth="2" />
          <path d="M480 58 l20 6 -20 8 Z" fill="#f2b866" />
          <rect x="424" y="232" width="24" height="122" fill="#1d2560" />
          <path d="M424 232 436 190 448 232 Z" fill="#2a3478" />
          <rect x="512" y="232" width="24" height="122" fill="#1d2560" />
          <path d="M512 232 524 190 536 232 Z" fill="#2a3478" />
          <g fill="#ffd27a">
            <rect x="466" y="206" width="7" height="12" rx="3" opacity="0.95" />
            <rect x="487" y="206" width="7" height="12" rx="3" opacity="0.85" />
            <rect x="466" y="238" width="7" height="12" rx="3" opacity="0.8" />
            <rect x="487" y="238" width="7" height="12" rx="3" opacity="0.95" />
            <rect x="466" y="272" width="7" height="12" rx="3" opacity="0.9" />
            <rect x="487" y="272" width="7" height="12" rx="3" opacity="0.75" />
            <rect x="400" y="240" width="7" height="11" rx="3" opacity="0.85" />
            <rect x="400" y="276" width="7" height="11" rx="3" opacity="0.7" />
            <rect x="552" y="240" width="7" height="11" rx="3" opacity="0.85" />
            <rect x="552" y="276" width="7" height="11" rx="3" opacity="0.7" />
            <rect x="432" y="266" width="6" height="10" rx="3" opacity="0.75" />
            <rect x="522" y="266" width="6" height="10" rx="3" opacity="0.75" />
          </g>
        </g>

        {/* 水面与倒影 */}
        <rect x="0" y="352" width="960" height="88" fill="url(#demo-water)" />
        <use
          href="#demo-castle"
          transform="translate(0 704) scale(1 -1)"
          opacity="0.18"
          clipPath="url(#demo-water-clip)"
        />
        <g stroke="#ffd8a0" strokeOpacity="0.35" strokeLinecap="round">
          <path d="M452 372 H508" strokeWidth="2" />
          <path d="M438 388 H522" strokeWidth="2" />
          <path d="M460 404 H500" strokeWidth="2" />
        </g>

        {/* 前景山坡与树木 */}
        <path
          d="M0 360 C 120 344 210 352 320 362 C 430 372 520 356 640 356 C 760 356 860 348 960 356 V 440 H 0 Z"
          fill="url(#demo-hill)"
        />
        <g fill="#060a1a">
          <path d="M96 356 l14 -34 14 34 Z" />
          <path d="M126 356 l18 -44 18 44 Z" />
          <path d="M158 356 l13 -30 13 30 Z" />
          <path d="M762 356 l15 -36 15 36 Z" />
          <path d="M792 356 l19 -46 19 46 Z" />
          <path d="M826 356 l13 -30 13 30 Z" />
        </g>
      </svg>

      {/* 片名：上移避开中央播放按钮 */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-28">
        <span className="font-serif text-[clamp(2rem,5.2vw,4.2rem)] font-semibold italic tracking-[0.1em] text-white/95 [text-shadow:0_6px_28px_rgba(120,160,255,0.55),0_2px_6px_rgba(10,16,40,0.6)]">
          Frozen
        </span>
        <span className="mt-1 h-px w-16 bg-linear-to-r from-transparent via-white/60 to-transparent" />
      </div>
    </div>
  );
}
