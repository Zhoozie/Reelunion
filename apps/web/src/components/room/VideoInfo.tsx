import { useTranslation } from 'react-i18next';
import { formatLongDuration } from '../../lib/format';
import { getVideoFormat } from '../../lib/room';
import type { RoomVideo } from '../../lib/room';
import type { SyncState } from './RoomStage';
import { AlertIcon, FilmIcon, SyncIcon, UserIcon } from '../icons';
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
 * 当前视频信息栏：缩略图 + 标题 + 格式/时长/添加人 + Change Video；
 * 同步异常（进度偏移 / 加载失败）时才显示状态按钮，其余状态保持简洁。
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
      className="flex items-center gap-2.5 rounded-xl border border-white/[0.07] bg-[#0e1a2e]/90 px-2.5 py-1.5 shadow-[0_18px_44px_-22px_rgba(0,0,0,0.9)] backdrop-blur-md"
      aria-label={t('room.info.aria')}
    >
      <VideoPoster
        isDemo={Boolean(video?.isDemo)}
        className="h-[34px] w-[54px] shrink-0 rounded-md border border-white/10"
      />

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-white">
          {video ? video.title : t('room.info.noVideo')}
        </p>
        {video ? (
          <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[10px] text-cream-400">
            <span className="inline-flex shrink-0 items-center gap-1">
              <FilmIcon className="h-3 w-3 shrink-0" />
              {formatLabel}
            </span>
            <span aria-hidden="true" className="text-cream-500">
              ·
            </span>
            <span className="shrink-0">{durationLabel}</span>
            <span aria-hidden="true" className="text-cream-500">
              ·
            </span>
            <span className="inline-flex min-w-0 items-center gap-1">
              <UserIcon className="h-3 w-3 shrink-0" />
              <span className="truncate">{t('room.info.addedBy', { name: addedByName })}</span>
            </span>
          </p>
        ) : (
          <p className="mt-0.5 truncate text-[10px] text-cream-400">{t('room.info.waitingHost')}</p>
        )}
      </div>

      {syncState === 'drift' && (
        <button
          type="button"
          onClick={onSync}
          title={t('room.player.syncToLatest')}
          className="inline-flex h-6 shrink-0 items-center gap-1 rounded-full border border-amber-400/35 bg-amber-400/10 px-2 text-[10px] font-semibold text-amber-200 transition hover:bg-amber-400/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60"
        >
          <SyncIcon className="h-3 w-3" />
          {t('room.player.outOfSyncShort')}
        </button>
      )}
      {syncState === 'failed' && (
        <span
          role="status"
          className="inline-flex h-6 shrink-0 items-center gap-1 rounded-full border border-[#ff7a6b]/30 bg-[#ff7a6b]/10 px-2 text-[10px] font-semibold text-[#ff9d8f]"
        >
          <AlertIcon className="h-3 w-3" />
          {t('room.player.loadFailed')}
        </span>
      )}

      <button
        type="button"
        onClick={onChangeVideo}
        disabled={!video || !isHost}
        title={hostOnlyHint ?? t('room.info.changeVideoTitle')}
        className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-gold-400/50 bg-transparent px-3 text-[11px] font-semibold text-gold-200 transition hover:border-gold-300/70 hover:bg-gold-400/10 hover:text-gold-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-gold-400/50 disabled:hover:bg-transparent disabled:hover:text-gold-200"
      >
        <SyncIcon className="h-3.5 w-3.5" />
        {t('room.info.changeVideo')}
      </button>
    </section>
  );
}
