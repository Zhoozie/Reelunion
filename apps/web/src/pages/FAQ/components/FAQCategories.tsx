import { useTranslation } from 'react-i18next';
import {
  AlertIcon,
  ChatIcon,
  ClapperIcon,
  FilmIcon,
  LockIcon,
  PlayIcon,
  SyncIcon,
  UsersIcon,
} from '../../../components/icons';
import { FAQ_CATEGORIES } from '../data/faqData';
import type { FAQCategoryId } from '../data/faqData';

interface FAQCategoriesProps {
  activeCategory: FAQCategoryId | null;
  onSelect: (category: FAQCategoryId | null) => void;
}

const CATEGORY_ICONS: Record<FAQCategoryId, typeof PlayIcon> = {
  'getting-started': PlayIcon,
  'rooms-invitations': UsersIcon,
  'video-playback': FilmIcon,
  playlist: ClapperIcon,
  'playback-sync': SyncIcon,
  'chat-members': ChatIcon,
  'privacy-security': LockIcon,
  troubleshooting: AlertIcon,
};

/** 分类导航：点击分类筛选问题，再次点击取消筛选 */
export function FAQCategories({ activeCategory, onSelect }: FAQCategoriesProps) {
  const { t } = useTranslation();

  return (
    <section className="mt-7" aria-label={t('faq.categoriesAria')}>
      <h2 className="text-[13px] font-bold text-white">{t('faq.categoriesTitle')}</h2>
      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
        {FAQ_CATEGORIES.map((category) => {
          const Icon = CATEGORY_ICONS[category.id];
          const active = activeCategory === category.id;
          return (
            <button
              key={category.id}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(active ? null : category.id)}
              className={`flex h-11 items-center gap-2.5 rounded-xl border px-3.5 text-left text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60 ${
                active
                  ? 'border-gold-400/60 bg-gold-400/[0.12] text-gold-100 shadow-[0_10px_24px_-16px_rgba(242,184,102,0.8)]'
                  : 'border-white/[0.08] bg-[#0d1729]/60 text-cream-200 hover:border-gold-400/35 hover:bg-white/[0.05] hover:text-white'
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-gold-200' : 'text-gold-400'}`} />
              {t(category.labelKey)}
            </button>
          );
        })}
      </div>
    </section>
  );
}
