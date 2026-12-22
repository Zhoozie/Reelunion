import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatLongDuration } from '../../lib/format';
import { getVideoFormat } from '../../lib/room';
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
 * 播放列表：弱化外层容器与标题栏，当前视频用「轻微提亮背景 + 左侧金色指示条 + Playing 小标签」区分；
 * 展开时显示完整队列（1–3 条完整展示，超出高度后内部滚动），收起时仅保留标题、数量与当前视频名称。
 */
export function VideoPlaylist({
  videos,
  currentVideo,
  members,
  currentUserId,
  isHost,
  onAddVideo,
  onChangeVideoAt,
  onPlayVideo,
  onRemoveVideo,
}: VideoPlaylistProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(true);
  const [menuIndex, setMenuIndex] = useState<number | null>(null);
  // 按列表下标定位当前视频，避免列表中同地址视频同时高亮
  const currentIndex = videos.findIndex((item) => isSameVideo(currentVideo, item));
  const hasCurrent = currentIndex >= 0;

  return (
    <section
      className="rounded-xl border border-white/[0.06] bg-[#0e1a2e]/90 shadow-[0_18px_44px_-22px_rgba(0,0,0,0.9)] backdrop-blur-md"
      aria-label={t('room.playlist.aria')}
    >
      {/* 标题栏：中等字重标题 + 数量 + 小型暖金 Add Video + 轻量折叠按钮 */}
      <div className="flex h-9 items-center gap-2 px-2.5">
        <ClapperIcon className="h-4 w-4 shrink-0 text-gold-400/90" />
        <h2 className="shrink-0 text-[12.5px] font-semibold text-white">
          {t('room.playlist.title')}
        </h2>
        <span className="shrink-0 text-[11px] text-cream-500">
          {t('room.playlist.count', { count: videos.length })}
        </span>

        {!open && (
          <span className="min-w-0 flex-1 truncate text-[11px] text-cream-400">
            {hasCurrent && currentVideo ? (
              <>
                <span aria-hidden="true" className="mr-1.5 text-cream-500">
                  ·
                </span>
                <span className="text-cream-100">{currentVideo.title}</span>
              </>
            ) : (
              <span className="text-cream-500">{t('room.playlist.noPlaying')}</span>
            )}
          </span>
        )}

        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          {open && (
            <button
              type="button"
              onClick={onAddVideo}
              disabled={!isHost}
              title={isHost ? t('room.playlist.addTitle') : t('room.playlist.addHostOnly')}
              className="inline-flex h-6 items-center gap-1 rounded-full border border-gold-400/35 bg-gold-400/[0.12] px-2.5 text-[10.5px] font-semibold text-gold-200 transition hover:border-gold-300/60 hover:bg-gold-400/20 hover:text-gold-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-gold-400/35 disabled:hover:bg-gold-400/[0.12] disabled:hover:text-gold-200"
            >
              <PlusIcon className="h-2.5 w-2.5" />
              {t('room.playlist.addVideo')}
            </button>
          )}

          {/* 轻量折叠按钮：无边框，箭头旋转 180° */}
          <button
            type="button"
            onClick={() => {
              setOpen((value) => !value);
              setMenuIndex(null);
            }}
            aria-label={open ? t('room.playlist.collapse') : t('room.playlist.expand')}
            aria-expanded={open}
            title={open ? t('room.playlist.collapse') : t('room.playlist.expand')}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-cream-300 transition-colors duration-200 hover:bg-white/[0.06] hover:text-gold-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
          >
            <ChevronDownIcon
              className={`h-4 w-4 transition-transform duration-300 ease-out ${
                open ? 'rotate-180' : 'rotate-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* 展开态：低对比度分隔线 + 队列列表，高度从 0 平滑展开，收起时向上淡出 */}
      <div
        className={`grid transition-all duration-300 ease-out ${
          open
            ? 'grid-rows-[1fr] translate-y-0 opacity-100'
            : 'pointer-events-none -translate-y-1 grid-rows-[0fr] opacity-0'
        }`}
        aria-hidden={!open}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="mx-2.5 border-t border-white/[0.06] pt-1">
            {videos.length === 0 ? (
              <p className="mb-1.5 rounded-lg border border-dashed border-white/10 px-3 py-2 text-center text-[11px] text-cream-500">
                {isHost ? t('room.playlist.emptyHost') : t('room.playlist.emptyMember')}
              </p>
            ) : (
              <ul className="room-scroll mb-1.5 flex max-h-[112px] flex-col gap-1 overflow-y-auto pr-0.5 xl:max-h-[180px]">
                {videos.map((item, index) => {
                  const current = index === currentIndex;
                  const addedBy =
                    members.find((member) => member.userId === item.addedBy)?.nickname ??
                    t('common.host');
                  const byLabel = item.addedBy === currentUserId ? t('common.you') : addedBy;
                  const menuOpen = menuIndex === index;

                  return (
                    <li
                      key={`${item.url}-${item.addedAt}`}
                      className={`relative shrink-0 overflow-hidden rounded-lg border border-transparent ${
                        current ? 'bg-white/[0.055]' : 'hover:bg-white/[0.03]'
                      }`}
                    >
                      {/* 左侧金色指示条：标识当前播放位置 */}
                      {current && (
                        <span
                          aria-hidden="true"
                          className="absolute bottom-1 left-0 top-1 w-[3px] rounded-full bg-gold-400 shadow-[0_0_8px_rgba(242,184,102,0.45)]"
                        />
                      )}

                      <div
                        className={`flex items-center gap-2 py-0.5 pr-1.5 ${
                          current ? 'pl-2.5' : 'pl-1.5'
                        }`}
                      >
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold ${
                            current
                              ? 'border-gold-400/50 text-gold-300'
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
                            {t('room.playlist.addedBy', {
                              format: getVideoFormat(item.url),
                              duration: formatLongDuration(item.duration),
                              name: byLabel,
                            })}
                          </p>
                        </div>

                        {current ? (
                          <span className="inline-flex h-[18px] shrink-0 items-center gap-1 rounded-full bg-gold-400/[0.14] px-1.5 text-[9px] font-semibold text-gold-300">
                            <span className="h-1 w-1 rounded-full bg-gold-300" />
                            {t('room.playlist.playing')}
                          </span>
                        ) : (
                          <span className="inline-flex h-[18px] shrink-0 items-center rounded-full bg-white/[0.05] px-1.5 text-[9px] font-medium text-cream-400">
                            {t('room.playlist.queued')}
                          </span>
                        )}

                        <span aria-hidden="true" className="h-5 w-px shrink-0 bg-white/10" />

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
                              {t('room.playlist.playThis')}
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
          </div>
        </div>
      </div>
    </section>
  );
}
