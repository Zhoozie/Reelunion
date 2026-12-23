import { useTranslation } from 'react-i18next';
import { formatLongDuration } from '../../lib/format';
import { getVideoFormat } from '../../lib/room';
import type { RoomVideo } from '../../lib/room';
import type { SyncState } from './RoomStage';
import { AlertIcon, CheckIcon, FilmIcon, SyncIcon, UserIcon } from '../icons';
import { VideoPoster } from './VideoPoster';

interface VideoInfoProps {
  video: RoomVideo | null;
  durationSeconds: number;
  addedByName: string;
  syncState: SyncState;
  isHost: boolean;
  onSync: () => void;
  /** 更换当前视频（替换当前视频） */
  onChangeVideo: () => void;
}

/**
 * 当前视频信息卡：海报缩略图 + 标题 + 格式/时长/添加人，
 * 右侧展示同步状态（Everyone is in sync / 进度不同步 / 加载失败）与更换视频入口。
 */
export function VideoInfo({
  video,
  durationSeconds,
  addedByName,
  syncState,
  isHost,
  onSync,
  onChangeVideo,
}: VideoInfoProps) {
  const { t } = useTranslation();
  const hostOnlyHint = isHost ? undefined : t('room.info.hostOnlyChange');
  const formatLabel = video ? getVideoFormat(video.url) : '';
  const durationLabel = formatLongDuration(durationSeconds);

  return (
    <section
      className="flex shrink-0 items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#0b1628]/85 px-3 py-2.5 shadow-[0_22px_54px_-26px_rgba(0,0,0,0.95)] backdrop-blur-md"
      aria-label={t('room.info.aria')}
    >
      <VideoPoster
        isDemo={Boolean(video?.isDemo)}
        className="h-16 w-24 shrink-0 rounded-xl border border-white/10"
      />

      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-bold text-white">
          {video ? video.title : t('room.info.noVideo')}
        </p>
        {video ? (
          <p className="mt-1 flex min-w-0 items-center gap-1.5 text-[10.5px] text-cream-400">
            <span className="inline-flex shrink-0 items-center gap-1">
              <FilmIcon className="h-3 w-3 shrink-0" />
              {formatLabel}
            </span>
            <span aria-hidden="true" className="text-cream-500">
              ·
            </span>
            <span className="shrink-0">{durationLabel}</span>
            <span aria-hidden="true" className="hidden text-cream-500 sm:inline">
              ·
            </span>
            <span className="hidden min-w-0 items-center gap-1 sm:inline-flex">
              <UserIcon className="h-3 w-3 shrink-0" />
              <span className="truncate">{t('room.info.addedBy', { name: addedByName })}</span>
            </span>
          </p>
        ) : (
          <p className="mt-1 truncate text-[10.5px] text-cream-400">{t('room.info.waitingHost')}</p>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {video && syncState === 'synced' && (
          <span className="inline-flex h-7 items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 text-[10.5px] font-semibold text-emerald-300">
            <CheckIcon className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t('room.info.everyoneInSync')}</span>
          </span>
        )}
        {video && syncState === 'syncing' && (
          <span className="inline-flex h-7 items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 text-[10.5px] font-semibold text-amber-200">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-400" />
            <span className="hidden sm:inline">{t('room.player.syncing')}</span>
          </span>
        )}
        {video && syncState === 'drift' && (
          <button
            type="button"
            onClick={onSync}
            title={t('room.player.syncToLatest')}
            className="inline-flex h-7 items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/10 px-2.5 text-[10.5px] font-semibold text-amber-200 transition hover:bg-amber-400/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60"
          >
            <SyncIcon className="h-3.5 w-3.5" />
            {t('room.player.outOfSyncShort')}
          </button>
        )}
        {video && syncState === 'failed' && (
          <span
            role="status"
            className="inline-flex h-7 items-center gap-1.5 rounded-full border border-[#ff7a6b]/30 bg-[#ff7a6b]/10 px-2.5 text-[10.5px] font-semibold text-[#ff9d8f]"
          >
            <AlertIcon className="h-3.5 w-3.5" />
            {t('room.player.loadFailed')}
          </span>
        )}

        <button
          type="button"
          onClick={onChangeVideo}
          disabled={!video || !isHost}
          aria-label={t('room.info.changeVideo')}
          title={hostOnlyHint ?? t('room.info.changeVideoTitle')}
          className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-gold-400/45 bg-transparent px-2.5 text-[10.5px] font-semibold text-gold-200 transition hover:border-gold-300/70 hover:bg-gold-400/10 hover:text-gold-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-gold-400/45 disabled:hover:bg-transparent disabled:hover:text-gold-200"
        >
          <SyncIcon className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">{t('room.info.changeVideo')}</span>
        </button>
      </div>
    </section>
  );
}
