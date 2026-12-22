import { useTranslation } from 'react-i18next';
import type { ToastMessage } from '../hooks/useToast';
import { AlertIcon, CheckIcon, CloseIcon } from './icons';

interface ToastRegionProps {
  toasts: ToastMessage[];
  onDismiss: (id: number) => void;
}

export function ToastRegion({ toasts, onDismiss }: ToastRegionProps) {
  const { t } = useTranslation();

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex flex-col items-center gap-2.5 px-4"
    >
      {toasts.map((toast) => {
        const isError = toast.type === 'error';

        return (
          <div
            key={toast.id}
            role={isError ? 'alert' : 'status'}
            className={`pointer-events-auto flex max-w-[calc(100vw-2rem)] items-center gap-2.5 rounded-full border py-2.5 pl-3.5 pr-3 text-sm font-medium shadow-[0_20px_50px_-16px_rgba(0,0,0,0.9)] backdrop-blur-xl animate-toast-in ${
              isError
                ? 'border-[#ff9d8a]/35 bg-[#2a1114]/95 text-[#ffd7cd]'
                : 'border-gold-400/35 bg-night-800/95 text-gold-100'
            }`}
          >
            {isError ? (
              <AlertIcon className="h-4 w-4 shrink-0 text-[#ff9d8a]" />
            ) : (
              <CheckIcon className="h-4 w-4 shrink-0 text-gold-300" />
            )}
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label={t('common.dismissToast')}
              className="ml-1 rounded-full p-1 opacity-60 transition hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
            >
              <CloseIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
