import { useState } from 'react';
import { formatShortDuration, formatTime } from '../../lib/format';
import type { RoomMember, RoomVideo } from '../../lib/room';
import {
  ChevronDownIcon,
  ClapperIcon,
  MoreVerticalIcon,
  PlayIcon,
  PlusIcon,
  SyncIcon,
  TrashIcon,
} from '../icons';
import { VideoPoster } from './VideoPoster';

interface VideoPlaylistProps {
  videos: RoomVideo[];
  currentVideo: RoomVideo | null;
  members: RoomMember[];
  currentUserId: string;
  isHost: boolean;
  /** 当前共享播放进度（秒） */
  currentTime: number;
  /** 当前视频总时长（秒） */
  totalDuration: number;
  playing: boolean;
  onAddVideo: () => void;
  /** 更换列表中指定位置的视频 */
  onChangeVideoAt: (index: number) => void;
  /** 切换播放列表中指定位置的视频 */
  onPlayVideo: (index: number) => void;
  /** 从列表中移除指定位置的视频 */
  onRemoveVideo: (index: number) => void;
}

function isSameVideo(a: RoomVideo | null, b: RoomVideo): boolean {
  return Boolean(a && a.url === b.url && a.addedAt === b.addedAt);
}

/**
 * 播放列表：展开时显示完整队列（当前视频金色描边 + 呼吸光效，待播放保持低调）；
 * 收起时保留精简播放栏，展示当前视频缩略图、名称与播放进度。
 */
export function VideoPlaylist({
  videos,
  currentVideo,
  members,
  currentUserId,
  isHost,
  currentTime,
  totalDuration,
  playing,
  onAddVideo,
  onChangeVideoAt,
  onPlayVideo,
  onRemoveVideo,
}: VideoPlaylistProps) {
  const [open, setOpen] = useState(true);
  const [menuIndex, setMenuIndex] = useState<number | null>(null);
  // 按列表下标定位当前视频，避免列表中同地址视频同时高亮
  const currentIndex = videos.findIndex((item) => isSameVideo(currentVideo, item));
  const hasCurrent = currentIndex >= 0;

  return (
    <section
      className="rounded-xl border border-white/[0.07] bg-[#0e1a2e]/90 p-1.5 shadow-[0_18px_44px_-22px_rgba(0,0,0,0.9)] backdrop-blur-md"
      aria-label="播放列表"
    >
      {/* 标题栏：标题 + 数量 + Add Video + 圆形折叠按钮 */}
      <div className="flex items-center gap-2">
        <ClapperIcon className="h-4 w-4 shrink-0 text-gold-400" />
        <h2 className="shrink-0 text-[13px] font-bold text-white">Playlist</h2>
        <span className="shrink-0 text-[11px] text-cream-500">
          {videos.length} {videos.length === 1 ? 'video' : 'videos'}
        </span>

        {!open && hasCurrent && (
          <span className="inline-flex h-5 shrink-0 items-center gap-1 rounded-full bg-gold-400/15 px-2 text-[9.5px] font-bold text-gold-300">
            <PlayIcon className="h-2.5 w-2.5" />
            Now Playing
          </span>
        )}

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onAddVideo}
            disabled={!isHost}
            title={isHost ? '添加新视频到播放列表' : '仅房主可以添加视频'}
            className="inline-flex h-7 items-center gap-1 rounded-full bg-linear-to-r from-[#ffe1a6] via-[#f5bd68] to-[#e19b40] px-3 text-[11px] font-extrabold text-[#2a1806] shadow-[0_8px_18px_-8px_rgba(242,184,102,0.7),inset_0_1px_0_rgba(255,255,255,0.5)] transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-200 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0e1a2e] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none disabled:hover:brightness-100"
          >
            <PlusIcon className="h-3 w-3" />
            Add Video
          </button>

          {/* 圆形折叠控制：暖金色微光，悬停增强，箭头旋转 180° */}
          <button
            type="button"
            onClick={() => {
              setOpen((value) => !value);
              setMenuIndex(null);
            }}
            aria-label={open ? '收起播放列表' : '展开播放列表'}
            aria-expanded={open}
            title={open ? '收起播放列表' : '展开播放列表'}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-gold-400/50 bg-gold-400/[0.08] text-gold-200 shadow-[0_0_10px_-2px_rgba(242,184,102,0.4),inset_0_1px_0_rgba(255,255,255,0.12)] transition-all duration-300 ease-out hover:border-gold-300/80 hover:bg-gold-400/20 hover:text-gold-100 hover:shadow-[0_0_16px_0_rgba(242,184,102,0.6),inset_0_1px_0_rgba(255,255,255,0.2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-300/70"
          >
            <ChevronDownIcon
              className={`h-4 w-4 transition-transform duration-300 ease-out ${
                open ? 'rotate-180' : 'rotate-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* 展开态：完整队列，高度从 0 平滑展开，收起时向上淡出 */}
      <div
        className={`grid transition-all duration-300 ease-out ${
          open
            ? 'grid-rows-[1fr] translate-y-0 opacity-100'
            : 'pointer-events-none -translate-y-1 grid-rows-[0fr] opacity-0'
        }`}
        aria-hidden={!open}
      >
        <div className="min-h-0 overflow-hidden">
          {videos.length === 0 ? (
            <p className="mt-1 rounded-lg border border-dashed border-white/10 px-3 py-2 text-center text-[11px] text-cream-500">
              {isHost ? '还没有视频，点击 Add Video 添加第一个视频' : '等待房主添加视频'}
            </p>
          ) : (
            <ul className="room-scroll mt-1 flex max-h-[104px] flex-col gap-1 overflow-y-auto pr-0.5">
              {videos.map((item, index) => {
                const current = index === currentIndex;
                const addedBy =
                  members.find((member) => member.userId === item.addedBy)?.nickname ?? 'Host';
                const byLabel = item.addedBy === currentUserId ? 'You' : addedBy;
                const menuOpen = menuIndex === index;

                return (
                  <li
                    key={`${item.url}-${item.addedAt}`}
                    className={`rounded-lg border ${
                      current
                        ? 'playlist-current-glow border-gold-400/60 bg-gold-400/[0.08]'
                        : 'border-transparent hover:bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex items-center gap-2 px-1.5 py-0.5">
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold ${
                          current
                            ? 'border-gold-400/70 text-gold-300'
                            : 'border-white/15 text-cream-400'
                        }`}
                      >
                        {index + 1}
                      </span>

                      <VideoPoster
                        isDemo={item.isDemo}
                        className="h-5 w-9 shrink-0 rounded border border-white/10"
                      />

                      <div className="min-w-0 flex-1">
                        <p
                          className={`truncate text-[11.5px] font-semibold leading-[1.2] ${
                            current ? 'text-white' : 'text-cream-300'
                          }`}
                        >
                          {item.title}
                        </p>
                        <p className="truncate text-[9.5px] leading-[1.2] text-cream-500">
                          {formatShortDuration(item.duration)} · by {byLabel}
                        </p>
                      </div>

                      {current ? (
                        <span className="inline-flex h-5 shrink-0 items-center gap-1 rounded-full bg-gold-400 px-2 text-[9.5px] font-bold text-[#2a1806]">
                          <PlayIcon className="h-2.5 w-2.5" />
                          Now Playing
                        </span>
                      ) : (
                        <span className="inline-flex h-5 shrink-0 items-center rounded-full bg-white/[0.07] px-2 text-[9.5px] font-medium text-cream-400">
                          Queued
                        </span>
                      )}

                      <span aria-hidden="true" className="h-5 w-px shrink-0 bg-white/10" />

                      <button
                        type="button"
                        onClick={() => setMenuIndex(menuOpen ? null : index)}
                        disabled={!isHost}
                        aria-label={`${item.title} 更多操作`}
                        aria-expanded={menuOpen}
                        title={isHost ? '更多操作' : '仅房主可以管理播放列表'}
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-cream-400 transition hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-cream-400"
                      >
                        <MoreVerticalIcon className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {menuOpen && (
                      <div className="flex flex-wrap items-center gap-1.5 border-t border-white/[0.06] px-2 py-1.5">
                        {!current && (
                          <button
                            type="button"
                            onClick={() => {
                              setMenuIndex(null);
                              onPlayVideo(index);
                            }}
                            className="inline-flex h-6 items-center gap-1 rounded-md border border-gold-400/40 bg-gold-400/10 px-2 text-[10.5px] font-semibold text-gold-200 transition hover:bg-gold-400/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
                          >
                            <PlayIcon className="h-2.5 w-2.5" />
                            播放此视频
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setMenuIndex(null);
                            onChangeVideoAt(index);
                          }}
                          className="inline-flex h-6 items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2 text-[10.5px] text-cream-100 transition hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
                        >
                          <SyncIcon className="h-3 w-3" />
                          更换视频
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMenuIndex(null);
                            onRemoveVideo(index);
                          }}
                          className="inline-flex h-6 items-center gap-1 rounded-md border border-[#ff7a6b]/30 bg-[#3a1218]/60 px-2 text-[10.5px] text-[#ff9d8f] transition hover:bg-[#4a161d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9d8f]/60"
                        >
                          <TrashIcon className="h-3 w-3" />
                          移出列表
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* 收起态：精简播放栏，保留当前视频缩略图、名称、播放进度与剩余数量 */}
      <div
        className={`grid transition-all duration-300 ease-out ${
          open
            ? 'pointer-events-none grid-rows-[0fr] opacity-0'
            : 'grid-rows-[1fr] opacity-100'
        }`}
        aria-hidden={open}
      >
        <div className="min-h-0 overflow-hidden">
          {hasCurrent && currentVideo ? (
            <div className="flex items-center gap-2 px-1 pt-1.5">
              <VideoPoster
                isDemo={currentVideo.isDemo}
                className="h-7 w-11 shrink-0 rounded-md border border-gold-400/30"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-white">{currentVideo.title}</p>
                <p className="truncate text-[10px] tabular-nums text-cream-400">
                  {formatTime(currentTime)} / {formatTime(totalDuration)} ·{' '}
                  <span className={playing ? 'text-gold-300' : 'text-cream-500'}>
                    {playing ? 'Playing' : 'Paused'}
                  </span>
                </p>
              </div>
              {videos.length > 1 && (
                <span className="shrink-0 rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] font-medium text-cream-300">
                  + {videos.length - 1} more
                </span>
              )}
            </div>
          ) : (
            <p className="px-1 pt-1.5 text-[11px] text-cream-500">No video playing</p>
          )}
        </div>
      </div>
    </section>
  );
}
