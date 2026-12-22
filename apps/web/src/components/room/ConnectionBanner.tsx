import { useTranslation } from 'react-i18next';
import type { ConnectionStatus } from '../../hooks/useConnectionStatus';
import { AlertIcon, Spinner, SyncIcon } from '../icons';

interface ConnectionBannerProps {
  status: Extract<ConnectionStatus, 'disconnected' | 'reconnecting' | 'failed'>;
  onRetry: () => void;
}

/**
 * 网络异常提示条（PRD 4.10.2）：放在房间顶部栏下方，不遮挡视频画面。
 * Connection Lost / Reconnecting... / Connection Failed（附重试操作）。
 */
export function ConnectionBanner({ status, onRetry }: ConnectionBannerProps) {
  const { t } = useTranslation();

  if (status === 'failed') {
    return (
      <div
        role="alert"
        className="flex items-center gap-2.5 rounded-xl border border-[#ff7a6b]/30 bg-[#3a1218]/80 px-3.5 py-2 text-cream-100 shadow-[0_12px_30px_-18px_rgba(0,0,0,0.9)] backdrop-blur-md"
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#ff7a6b]/35 bg-[#ff7a6b]/10 text-[#ff9d8f]">
          <AlertIcon className="h-3.5 w-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-white">{t('room.connection.failedTitle')}</p>
          <p className="mt-0.5 truncate text-[11px] text-cream-400">
            {t('room.connection.failedDesc')}
          </p>
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-gold-400/50 bg-gold-400/10 px-3 text-[11px] font-semibold text-gold-100 transition hover:border-gold-300/70 hover:bg-gold-400/20 hover:text-gold-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
        >
          <SyncIcon className="h-3 w-3" />
          {t('common.retry')}
        </button>
      </div>
    );
  }

  if (status === 'reconnecting') {
    return (
      <div
        role="status"
        className="flex items-center gap-2.5 rounded-xl border border-amber-400/30 bg-[#2a1f0c]/80 px-3.5 py-2 text-cream-100 shadow-[0_12px_30px_-18px_rgba(0,0,0,0.9)] backdrop-blur-md"
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-amber-400/35 bg-amber-400/10">
          <Spinner className="h-3.5 w-3.5 animate-spin text-amber-300" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-amber-100">
            {t('room.connection.reconnectingTitle')}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-cream-400">
            {t('room.connection.reconnectingDesc')}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      role="alert"
      className="flex items-center gap-2.5 rounded-xl border border-amber-400/35 bg-[#2a1f0c]/85 px-3.5 py-2 text-cream-100 shadow-[0_12px_30px_-18px_rgba(0,0,0,0.9)] backdrop-blur-md"
    >
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-amber-400/40 bg-amber-400/10">
        <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-amber-100">{t('room.connection.lostTitle')}</p>
        <p className="mt-0.5 truncate text-[11px] text-cream-400">
          {t('room.connection.lostDesc')}
        </p>
      </div>
    </div>
  );
}
