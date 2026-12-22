import { useTranslation } from 'react-i18next';
import { ReelIcon } from './icons';

export function HomeFooter() {
  const { t } = useTranslation();

  return (
    <footer className="relative z-10 mt-auto flex items-center justify-center gap-3 px-4 pb-[clamp(10px,2vh,20px)] pt-2 text-[10px] font-medium uppercase tracking-[0.18em] text-cream-300/70 sm:gap-4 sm:text-[11px] sm:tracking-[0.3em]">
      <span className="h-px w-12 bg-linear-to-r from-transparent to-white/25 sm:w-24" />
      <span className="flex items-center gap-2.5 whitespace-nowrap">
        <ReelIcon className="h-4 w-4 text-gold-400/80" />
        {t('home.footer', { tagline: t('common.tagline') })}
      </span>
      <span className="h-px w-12 bg-linear-to-l from-transparent to-white/25 sm:w-24" />
    </footer>
  );
}
