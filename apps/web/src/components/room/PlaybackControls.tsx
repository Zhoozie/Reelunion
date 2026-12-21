import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { formatTime } from '../../lib/format';
import { getVideoFormat } from '../../lib/room';
import type { RoomVideo } from '../../lib/room';
import {
  CheckIcon,
  ExpandIcon,
  Forward10Icon,
  PauseIcon,
  PictureInPictureIcon,
  PlayIcon,
  Rewind10Icon,
  SettingsIcon,
  SubtitlesIcon,
  VolumeIcon,
  VolumeMuteIcon,
} from '../icons';

/** 画面适配方式（本地设置，不同步给其他成员） */
export type FitMode = 'contain' | 'cover';

const PLAYBACK_RATES = [
  { value: 1, label: '1.0x' },
  { value: 1.25, label: '1.25x' },
  { value: 1.5, label: '1.5x' },
  { value: 2, label: '2.0x' },
] as const;

const controlButtonClass =
  'flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-white/90 transition hover:text-gold-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/70 disabled:cursor-not-allowed disabled:text-white/40 disabled:hover:text-white/40';

interface PlaybackControlsProps {
  video: RoomVideo | null;
  playing: boolean;
  currentTime: number;
  totalDuration: number;
  isHost: boolean;
  volume: number;
  muted: boolean;
  onVolumeChange: (value: number) => void;
  onToggleMute: () => void;
  onTogglePlay: () => void;
  onSeek: (value: number) => void;
  onRewind10: () => void;
  onForward10: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  pipSupported: boolean;
  pipActive: boolean;
  onTogglePip: () => void;
  playbackRate: number;
  fitMode: FitMode;
  onPlaybackRateChange: (rate: number) => void;
  onFitModeChange: (mode: FitMode) => void;
}

/**
 * 播放器底部控制栏：进度条 + 播放/暂停、快退/前进 10 秒、音量与静音、时间、
 * 字幕（占位）、播放设置（倍速 / 画面适配 / 来源）、画中画、全屏。
 */
export function PlaybackControls({
  video,
  playing,
  currentTime,
  totalDuration,
  isHost,
  volume,
  muted,
  onVolumeChange,
  onToggleMute,
  onTogglePlay,
  onSeek,
  onRewind10,
  onForward10,
  isFullscreen,
  onToggleFullscreen,
  pipSupported,
  pipActive,
  onTogglePip,
  playbackRate,
  fitMode,
  onPlaybackRateChange,
  onFitModeChange,
}: PlaybackControlsProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);

  const effectiveVolume = muted ? 0 : volume;
  const progress = totalDuration > 0 ? Math.min(100, (currentTime / totalDuration) * 100) : 0;
  const canSeek = isHost && totalDuration > 0;

  // 点击设置菜单外部或按 ESC 时关闭
  useEffect(() => {
    if (!settingsOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!settingsRef.current?.contains(event.target as Node)) setSettingsOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSettingsOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [settingsOpen]);

  return (
    <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/90 via-black/55 to-transparent px-3 pb-2 pt-10 sm:px-3.5">
      {/* 视频进度条 */}
      <input
        type="range"
        min={0}
        max={totalDuration > 0 ? totalDuration : 1}
        step={0.1}
        value={Math.min(currentTime, totalDuration > 0 ? totalDuration : 1)}
        onChange={(event) => onSeek(Number(event.target.value))}
        disabled={!canSeek}
        aria-label="播放进度"
        title={isHost ? '拖动调整播放进度' : '仅房主可调整播放进度'}
        className="video-range mb-1.5 w-full"
        style={{ '--progress': `${progress}%` } as CSSProperties}
      />

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 sm:gap-2">
        {/* 左侧：音量与时间 */}
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          {/* 音量：静音开关 + 音量滑块 */}
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted || volume === 0 ? '取消静音' : '静音'}
              title={muted || volume === 0 ? '取消静音' : '静音'}
              className={controlButtonClass}
            >
              {muted || volume === 0 ? (
                <VolumeMuteIcon className="h-[17px] w-[17px]" />
              ) : (
                <VolumeIcon className="h-[17px] w-[17px]" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={effectiveVolume}
              onChange={(event) => onVolumeChange(Number(event.target.value))}
              aria-label="音量"
              className="video-range hidden w-16 sm:block sm:w-20"
              style={{ '--progress': `${effectiveVolume * 100}%` } as CSSProperties}
            />
          </div>

          {/* 当前时间 / 总时长 */}
          <span className="shrink-0 whitespace-nowrap tabular-nums text-[10.5px] text-white/90 sm:text-xs">
            {formatTime(currentTime)}{' '}
            <span className="text-white/45">/ {formatTime(totalDuration)}</span>
          </span>
        </div>

        {/* 中央：快退 10 秒 / 播放暂停 / 前进 10 秒 */}
        <div className="flex items-center justify-center gap-1 sm:gap-1.5">
          {/* 快退 10 秒 */}
          <button
            type="button"
            onClick={onRewind10}
            disabled={!isHost || totalDuration <= 0}
            aria-label="快退 10 秒"
            title={isHost ? '快退 10 秒' : '仅房主可控制播放'}
            className={controlButtonClass}
          >
            <Rewind10Icon className="h-[18px] w-[18px]" />
          </button>

          {/* 播放 / 暂停 */}
          <button
            type="button"
            onClick={onTogglePlay}
            disabled={!isHost}
            aria-label={playing ? '暂停' : '播放'}
            title={isHost ? (playing ? '暂停' : '播放') : '仅房主可控制播放'}
            className={`${controlButtonClass} text-white`}
          >
            {playing ? (
              <PauseIcon className="h-[18px] w-[18px]" />
            ) : (
              <PlayIcon className="h-[18px] w-[18px]" />
            )}
          </button>

          {/* 前进 10 秒 */}
          <button
            type="button"
            onClick={onForward10}
            disabled={!isHost || totalDuration <= 0}
            aria-label="前进 10 秒"
            title={isHost ? '前进 10 秒' : '仅房主可控制播放'}
            className={controlButtonClass}
          >
            <Forward10Icon className="h-[18px] w-[18px]" />
          </button>
        </div>

        {/* 右侧：字幕 / 设置 / 画中画 / 全屏 */}
        <div className="flex items-center justify-end gap-1 sm:gap-1.5">
          {/* 字幕：V0.1 暂不实现，仅保留入口占位 */}
          <button
            type="button"
            disabled
            aria-label="字幕"
            title="字幕功能暂未开放"
            className={controlButtonClass}
          >
            <SubtitlesIcon className="h-[17px] w-[17px]" />
          </button>

          {/* 播放设置（本地）：倍速 / 画面适配 / 来源信息 */}
          <div ref={settingsRef} className="relative">
            <button
              type="button"
              onClick={() => setSettingsOpen((value) => !value)}
              aria-label="播放设置"
              aria-expanded={settingsOpen}
              aria-haspopup="dialog"
              title="播放设置"
              className={`${controlButtonClass} ${settingsOpen ? 'bg-white/10 text-gold-300' : ''}`}
            >
              <SettingsIcon className="h-[17px] w-[17px]" />
            </button>

            {settingsOpen && (
              <div
                role="dialog"
                aria-label="播放设置"
                className="animate-menu-in absolute bottom-full right-0 mb-2 w-48 rounded-xl border border-white/10 bg-[#0d1729]/95 p-2.5 shadow-[0_18px_44px_-16px_rgba(0,0,0,0.9)] backdrop-blur-md"
              >
                <p className="px-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-cream-500">
                  播放速度
                </p>
                <div className="mt-1.5 grid grid-cols-4 gap-1">
                  {PLAYBACK_RATES.map(({ value, label }) => {
                    const active = value === playbackRate;
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => onPlaybackRateChange(value)}
                        className={`h-6 rounded-md text-[10.5px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60 ${
                          active
                            ? 'bg-gold-400/20 text-gold-200 ring-1 ring-gold-400/60'
                            : 'bg-white/[0.04] text-cream-300 hover:bg-white/[0.09] hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                <p className="mt-2.5 px-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-cream-500">
                  画面适配
                </p>
                <div className="mt-1.5 grid grid-cols-2 gap-1">
                  {(['contain', 'cover'] as const).map((mode) => {
                    const active = mode === fitMode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => onFitModeChange(mode)}
                        className={`flex h-6 items-center justify-center gap-1 rounded-md text-[10.5px] font-semibold capitalize transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60 ${
                          active
                            ? 'bg-gold-400/20 text-gold-200 ring-1 ring-gold-400/60'
                            : 'bg-white/[0.04] text-cream-300 hover:bg-white/[0.09] hover:text-white'
                        }`}
                      >
                        {active && <CheckIcon className="h-2.5 w-2.5" />}
                        {mode}
                      </button>
                    );
                  })}
                </div>

                {video && (
                  <>
                    <p className="mt-2.5 px-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-cream-500">
                      播放来源
                    </p>
                    <p className="mt-1 truncate px-1 text-[10.5px] text-cream-300" title={video.title}>
                      {video.title} · {getVideoFormat(video.url)}
                    </p>
                  </>
                )}

                <p className="mt-2 px-1 text-[9.5px] leading-relaxed text-cream-500">
                  倍速与画面适配仅对当前设备生效
                </p>
              </div>
            )}
          </div>

          {/* 画中画（仅真实视频且浏览器支持时可用） */}
          <button
            type="button"
            onClick={onTogglePip}
            disabled={!pipSupported}
            aria-label={pipActive ? '退出画中画' : '画中画'}
            title={
              pipSupported
                ? pipActive
                  ? '退出画中画'
                  : '画中画'
                : '当前视频源或浏览器不支持画中画'
            }
            className={`${controlButtonClass} ${pipActive ? 'text-gold-300' : ''}`}
          >
            <PictureInPictureIcon className="h-[17px] w-[17px]" />
          </button>

          {/* 全屏 */}
          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? '退出全屏' : '全屏播放'}
            title={isFullscreen ? '退出全屏' : '全屏播放'}
            className={controlButtonClass}
          >
            <ExpandIcon className="h-[17px] w-[17px]" />
          </button>
        </div>
      </div>
    </div>
  );
}
