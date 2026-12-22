import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { FAQEntry } from '../data/faqData';
import { FAQItem } from './FAQItem';

interface FAQAccordionProps {
  title: string;
  items: FAQEntry[];
  onClear: () => void;
}

/** 手风琴问答列表：同一时间只展开一条，支持无结果提示与清空筛选 */
export function FAQAccordion({ title, items, onClear }: FAQAccordionProps) {
  const { t } = useTranslation();
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <section className="mt-7" aria-label={t('faq.listAria')}>
      <h2 className="text-[13px] font-bold text-white">{title}</h2>

      {items.length === 0 ? (
        <div className="mt-3 flex flex-col items-center rounded-xl border border-dashed border-white/[0.12] bg-[#0d1729]/50 px-6 py-8 text-center">
          <p className="text-sm font-semibold text-cream-100">{t('faq.noResultsTitle')}</p>
          <p className="mt-1 text-xs text-cream-400">{t('faq.noResultsDesc')}</p>
          <button
            type="button"
            onClick={onClear}
            className="mt-3.5 inline-flex h-8 items-center rounded-full border border-gold-400/45 bg-gold-400/10 px-4 text-xs font-semibold text-gold-100 transition hover:border-gold-300/70 hover:bg-gold-400/20 hover:text-gold-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
          >
            {t('faq.clearFilters')}
          </button>
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          {items.map((item) => (
            <FAQItem
              key={item.id}
              item={item}
              open={openId === item.id}
              onToggle={() => setOpenId((current) => (current === item.id ? null : item.id))}
            />
          ))}
        </div>
      )}
    </section>
  );
}
