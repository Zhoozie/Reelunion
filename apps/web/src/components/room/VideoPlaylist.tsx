import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatLongDuration } from '../../lib/format';
import { getVideoFormat } from '../../lib/room';
import type { RoomVideo } from '../../lib/room';
import {
  ChevronLeftIcon,
  DragHandleIcon,
  MoreVerticalIcon,
  PlaylistIcon,
  PlusIcon,
  SyncIcon,
  TrashIcon,
} from '../icons';
import { VideoPoster } from './VideoPoster';

interface VideoPlaylistProps {
  videos: RoomVideo[];
  currentVideo: RoomVideo | null;
  isHost: boolean;
  /** 收起为左侧图标轨道 */
  onCollapse: () => void;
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
 * 左栏播放列表：标题与数量、带缩略图的队列卡片、当前项金色高亮与 Playing 标签、
 * 底部描金「Add Video」按钮；队列超出高度时内部滚动，点击折叠按钮收起为左侧图标轨道。
 */
export function VideoPlaylist({
  videos,
  currentVideo,
  isHost,
  onCollapse,
  onAddVideo,
  onChangeVideoAt,
  onPlayVideo,
  onRemoveVideo,
}: VideoPlaylistProps) {
  const { t } = useTranslation();
  const [menuIndex, setMenuIndex] = useState<number | null>(null);
  // 按列表下标定位当前视频，避免列表中同地址视频同时高亮
  const currentIndex = videos.findIndex((item) => isSameVideo(currentVideo, item));

  return (
    <section
      className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b1628]/85 shadow-[0_22px_54px_-26px_rgba(0,0,0,0.95)] backdrop-blur-md lg:h-full"
      aria-label={t('room.playlist.aria')}
    >
      {/* 标题栏：图标 + Playlist / 数量 + 圆形折叠按钮 */}
      <div className="flex items-center gap-2.5 px-3.5 pb-2.5 pt-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gold-400/25 bg-gold-400/10 text-gold-300">
          <PlaylistIcon className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[13px] font-bold text-white">
            {t('room.playlist.title')}
          </h2>
          <p className="mt-0.5 text-[10.5px] text-cream-500">
            {t('room.playlist.count', { count: videos.length })}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setMenuIndex(null);
            onCollapse();
          }}
          aria-label={t('room.playlist.collapse')}
          aria-expanded="true"
          title={t('room.playlist.collapse')}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-cream-300 transition hover:border-gold-400/40 hover:text-gold-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
        >
          <ChevronLeftIcon className="h-3.5 w-3.5" />
        </button>
      </div>

      <>
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="mx-3.5 border-t border-white/[0.07]" />

          {videos.length === 0 ? (
            <p className="m-2.5 rounded-xl border border-dashed border-white/10 px-3 py-6 text-center text-[11px] leading-relaxed text-cream-500">
              {isHost ? t('room.playlist.emptyHost') : t('room.playlist.emptyMember')}
            </p>
          ) : (
            <ul className="room-scroll flex max-h-[300px] min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2.5 py-2.5 lg:max-h-none">
              {videos.map((item, index) => {
                const current = index === currentIndex;
                const menuOpen = menuIndex === index;

                return (
                  <li
                    key={`${item.url}-${item.addedAt}`}
                    className={`relative shrink-0 overflow-hidden rounded-xl border transition ${
                      current
                        ? 'border-gold-400/60 bg-gold-400/[0.07] shadow-[inset_0_0_0_1px_rgba(242,184,102,0.08)]'
                        : 'border-white/[0.06] bg-white/[0.025] hover:border-white/[0.12] hover:bg-white/[0.045]'
                    }`}
                  >
                    <div
                      className="flex items-center gap-2 p-1.5"
                      onDoubleClick={(event) => {
                        if (!isHost || current) return;
                        if ((event.target as HTMLElement).closest('button')) return;
                        onPlayVideo(index);
                      }}
                      title={
                        isHost && !current ? t('room.playlist.doubleClickPlay') : undefined
                      }
                    >
                      <span
                        aria-hidden="true"
                        className="flex h-7 w-3 shrink-0 items-center justify-center text-cream-500/60"
                      >
                        <DragHandleIcon className="h-3.5 w-3.5" />
                      </span>

                      <VideoPoster
                        isDemo={item.isDemo}
                        className="h-12 w-9 shrink-0 rounded-lg border border-white/10"
                      />

                      <div className="min-w-0 flex-1">
                        <p
                          className={`truncate text-[11.5px] font-semibold leading-tight ${
                            current ? 'text-white' : 'text-cream-100'
                          }`}
                        >
                          {item.title}
                        </p>
                        <div className="mt-1 flex items-center">
                          {current ? (
                            <span className="inline-flex h-[17px] items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-1.5 text-[8.5px] font-semibold text-emerald-300">
                              <span className="h-1 w-1 rounded-full bg-emerald-400" />
                              {t('room.playlist.playing')}
                            </span>
                          ) : (
                            <span className="inline-flex h-[17px] items-center rounded-full border border-white/[0.06] bg-white/[0.05] px-1.5 text-[8.5px] font-medium text-cream-400">
                              {t('room.playlist.queued')}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 truncate text-[9px] leading-tight text-cream-500">
                          {t('room.playlist.meta', {
                            format: getVideoFormat(item.url),
                            duration: formatLongDuration(item.duration),
                          })}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setMenuIndex(menuOpen ? null : index)}
                        disabled={!isHost}
                        aria-label={t('room.playlist.moreActionsAria', { title: item.title })}
                        aria-expanded={menuOpen}
                        title={
                          isHost
                            ? t('room.playlist.moreActions')
                            : t('room.playlist.moreActionsHostOnly')
                        }
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-cream-400 transition hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-cream-400"
                      >
                        <MoreVerticalIcon className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {menuOpen && (
                      <div className="flex flex-wrap items-center gap-1.5 border-t border-white/[0.06] px-2 py-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setMenuIndex(null);
                            onChangeVideoAt(index);
                          }}
                          className="inline-flex h-6 items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2 text-[10.5px] text-cream-100 transition hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
                        >
                          <SyncIcon className="h-3 w-3" />
                          {t('room.playlist.changeVideo')}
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
                          {t('room.playlist.remove')}
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          <div className="mt-auto px-2.5 pb-2.5 pt-1">
            <button
              type="button"
              onClick={onAddVideo}
              disabled={!isHost}
              title={isHost ? t('room.playlist.addTitle') : t('room.playlist.addHostOnly')}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-gold-400/45 bg-gold-400/[0.06] text-xs font-semibold text-gold-200 transition hover:border-gold-300/70 hover:bg-gold-400/[0.14] hover:text-gold-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-gold-400/45 disabled:hover:bg-gold-400/[0.06] disabled:hover:text-gold-200"
            >
              <PlusIcon className="h-4 w-4" />
              {t('room.playlist.addVideo')}
            </button>
          </div>
        </div>
      </>
    </section>
  );
}
