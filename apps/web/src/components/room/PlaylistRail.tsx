import { useTranslation } from 'react-i18next';
import type { RoomVideo } from '../../lib/room';
import { FilmIcon, ListMenuIcon, PlusIcon } from '../icons';
import { RailTooltip } from './RailTooltip';
import { VideoPoster } from './VideoPoster';

interface PlaylistRailProps {
  videos: RoomVideo[];
  currentVideo: RoomVideo | null;
  isHost: boolean;
  onExpand: () => void;
  onAddVideo: () => void;
}

function isSameVideo(a: RoomVideo | null, b: RoomVideo): boolean {
  return Boolean(a && a.url === b.url && a.addedAt === b.addedAt);
}

/** 左栏收起态：Playlist 图标轨道 + 当前/待播缩略图 + 快捷添加 */
export function PlaylistRail({
  videos,
  currentVideo,
  isHost,
  onExpand,
  onAddVideo,
}: PlaylistRailProps) {
  const { t } = useTranslation();
  const currentIndex = videos.findIndex((item) => isSameVideo(currentVideo, item));
  const current = currentIndex >= 0 ? currentVideo : null;
  // 当前视频之后的队列优先展示，便于快速识别「下一部」
  const orderedUpcoming =
    currentIndex >= 0
      ? [...videos.slice(currentIndex + 1), ...videos.slice(0, currentIndex)]
      : videos;
  const remainingCount = orderedUpcoming.length;
  const visibleUpcoming = orderedUpcoming.slice(0, current ? 2 : 3);
  const addLabel = isHost ? t('room.playlist.addVideo') : t('room.playlist.addHostOnly');

  return (
    <aside
      className="relative z-20 flex w-[68px] shrink-0 flex-col items-center gap-2 rounded-2xl border border-gold-400/30 bg-[#0b1628]/85 px-2 py-2.5 shadow-[0_22px_54px_-26px_rgba(0,0,0,0.95),0_0_24px_-12px_rgba(242,184,102,0.35)] backdrop-blur-md lg:h-full"
      aria-label={t('room.playlist.aria')}
    >
      {/* 展开播放列表 + 待播放数量 */}
      <button
        type="button"
        onClick={onExpand}
        aria-label={t('room.rail.showPlaylist')}
        title={t('room.rail.showPlaylist')}
        className="group relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gold-400/35 bg-gold-400/10 text-gold-200 transition hover:border-gold-300/60 hover:bg-gold-400/20 hover:text-gold-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
      >
        <ListMenuIcon className="h-5 w-5" />
        {remainingCount > 0 && (
          <span
            title={t('room.rail.queuedCount', { n: remainingCount })}
            className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full border border-[#0b1628] bg-gold-400 px-1 text-[9px] font-bold leading-none text-[#231406]"
          >
            {remainingCount > 9 ? '9+' : remainingCount}
          </span>
        )}
        <RailTooltip side="right" label={t('room.rail.showPlaylist')} />
      </button>

      <div className="flex min-h-0 flex-1 flex-col items-center gap-2">
        {current && (
          <button
            type="button"
            onClick={onExpand}
            aria-label={current.title}
            title={current.title}
            className="group relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gold-400/70 bg-gold-400/10 shadow-[0_0_14px_-4px_rgba(242,184,102,0.55)] transition hover:border-gold-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
          >
            <VideoPoster isDemo={current.isDemo} className="h-9 w-9 rounded-lg border border-white/10" />
            <span
              aria-hidden="true"
              className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#0b1628] bg-emerald-400"
            />
            <RailTooltip side="right" label={current.title} />
          </button>
        )}

        {visibleUpcoming.map((item) => (
          <button
            key={`${item.url}-${item.addedAt}`}
            type="button"
            onClick={onExpand}
            aria-label={item.title}
            title={item.title}
            className="group relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] opacity-80 transition hover:border-gold-400/45 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
          >
            <VideoPoster isDemo={item.isDemo} className="h-9 w-9 rounded-lg border border-white/10" />
            <RailTooltip side="right" label={item.title} />
          </button>
        ))}

        {videos.length === 0 && (
          <span
            aria-hidden="true"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-dashed border-white/10 text-cream-500"
          >
            <FilmIcon className="h-5 w-5" />
          </span>
        )}
      </div>

      {/* 快捷添加视频 */}
      <button
        type="button"
        onClick={onAddVideo}
        disabled={!isHost}
        aria-label={addLabel}
        title={addLabel}
        className="group relative mt-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gold-400/45 bg-gold-400/[0.08] text-gold-200 transition hover:border-gold-300/70 hover:bg-gold-400/[0.18] hover:text-gold-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-gold-400/45 disabled:hover:bg-gold-400/[0.08] disabled:hover:text-gold-200"
      >
        <PlusIcon className="h-5 w-5" />
        <RailTooltip side="right" label={addLabel} />
      </button>
    </aside>
  );
}
