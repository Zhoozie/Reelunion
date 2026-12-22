import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppNavbar } from '../../components/AppNavbar';
import { ReelIcon } from '../../components/icons';
import { navigate } from '../../hooks/useRouter';
import type { ToastType } from '../../hooks/useToast';
import type { GuestIdentity } from '../../lib/identity';
import { FAQAccordion } from './components/FAQAccordion';
import { FAQCategories } from './components/FAQCategories';
import { FAQContact } from './components/FAQContact';
import { FAQHero } from './components/FAQHero';
import { FAQSearch } from './components/FAQSearch';
import { FAQ_CATEGORIES, FAQ_ITEMS } from './data/faqData';
import type { FAQCategoryId, FAQEntry } from './data/faqData';

interface FAQPageProps {
  identity: GuestIdentity;
  onRename: (nickname: string) => void;
  onNotify: (type: ToastType, message: string) => void;
  onNavigateHome: () => void;
  onNavigateCreate: () => void;
  onNavigateJoin: () => void;
}

/** FAQ 页面：顶部搜索 + 分类导航 + 手风琴问答 + 联系支持 */
export function FAQPage({
  identity,
  onRename,
  onNotify,
  onNavigateHome,
  onNavigateCreate,
  onNavigateJoin,
}: FAQPageProps) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<FAQCategoryId | null>(null);

  useEffect(() => {
    document.title = t('meta.faq');
  }, [t]);

  const localizedItems = useMemo<FAQEntry[]>(
    () =>
      FAQ_ITEMS.map(({ id, category }) => ({
        id,
        category,
        question: t(`faq.items.${id}.question`),
        answer: t(`faq.items.${id}.answer`, { returnObjects: true }) as string[],
        keywords: t(`faq.items.${id}.keywords`, { returnObjects: true }) as string[],
      })),
    [t],
  );

  const normalizedQuery = query.trim().toLowerCase();

  const filteredItems = useMemo(() => {
    const terms = normalizedQuery.split(/\s+/).filter(Boolean);
    return localizedItems.filter((item) => {
      if (activeCategory && item.category !== activeCategory) return false;
      if (terms.length === 0) return true;
      const haystack = [item.question, ...item.answer, ...(item.keywords ?? [])]
        .join(' ')
        .toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });
  }, [activeCategory, localizedItems, normalizedQuery]);

  const activeCategoryLabel = activeCategory
    ? t(FAQ_CATEGORIES.find((category) => category.id === activeCategory)?.labelKey ?? '')
    : null;

  const listTitle = normalizedQuery
    ? t('faq.searchResults', { n: filteredItems.length })
    : (activeCategoryLabel ?? t('faq.popularQuestions'));

  return (
    <div className="relative flex min-h-svh flex-col overflow-x-clip bg-[radial-gradient(120%_90%_at_50%_0%,#13203a_0%,#0a1424_45%,#050a14_100%)]">
      <div aria-hidden="true" className="cinema-grain pointer-events-none fixed inset-0 z-0" />

      <AppNavbar
        identity={identity}
        onNavigateHome={onNavigateHome}
        onNavigateCreate={onNavigateCreate}
        onNavigateJoin={onNavigateJoin}
        onRename={onRename}
        onNotify={onNotify}
      />

      <main className="relative z-10 mx-auto w-full max-w-[920px] flex-1 px-5 pb-14 pt-[clamp(88px,13vh,116px)] sm:px-7">
        <FAQHero />
        <FAQSearch value={query} onChange={setQuery} />
        <FAQCategories activeCategory={activeCategory} onSelect={setActiveCategory} />
        <FAQAccordion
          title={listTitle}
          items={filteredItems}
          onClear={() => {
            setQuery('');
            setActiveCategory(null);
          }}
        />
        <FAQContact />
      </main>

      {/* 页脚 */}
      <footer className="relative z-10 border-t border-white/[0.07] bg-[#070d1b]/80">
        <div className="mx-auto flex w-full max-w-[1120px] flex-col items-start justify-between gap-4 px-5 py-6 sm:flex-row sm:items-center sm:px-7">
          <div className="flex items-center gap-2.5">
            <ReelIcon className="h-7 w-7 text-gold-400" />
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-gold-300">
                Reelunion
              </p>
              <p className="mt-0.5 text-[10.5px] text-cream-500">{t('common.tagline')}</p>
            </div>
          </div>
          <div className="flex items-center gap-5 text-[11px] text-cream-400">
            <button
              type="button"
              onClick={() => navigate('/about')}
              className="font-medium text-cream-300 transition hover:text-gold-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
            >
              {t('common.about')}
            </button>
            <button
              type="button"
              onClick={() => navigate('/privacy')}
              className="font-medium text-cream-300 transition hover:text-gold-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
            >
              {t('common.privacy')}
            </button>
            <span className="font-semibold text-gold-300" aria-current="page">
              {t('common.faq')}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
