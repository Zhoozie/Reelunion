import { useTranslation } from 'react-i18next';
import { CloseIcon, SearchIcon } from '../../../components/icons';

interface FAQSearchProps {
  value: string;
  onChange: (value: string) => void;
}

/** 顶部搜索框：按关键词实时筛选问题与回答 */
export function FAQSearch({ value, onChange }: FAQSearchProps) {
  const { t } = useTranslation();

  return (
    <div className="relative mt-6">
      <label htmlFor="faq-search-input" className="sr-only">
        {t('faq.searchLabel')}
      </label>
      <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cream-400" />
      <input
        id="faq-search-input"
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={t('faq.searchPlaceholder')}
        autoComplete="off"
        spellCheck={false}
        className="h-11 w-full rounded-xl border border-white/10 bg-[#0d1729]/80 pl-10 pr-10 text-sm text-cream-100 outline-none transition placeholder:text-cream-500 focus:border-gold-400/60 focus:bg-[#0d1729] [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label={t('faq.clearSearch')}
          className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-cream-400 transition hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
        >
          <CloseIcon className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
