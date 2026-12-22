import { useTranslation } from 'react-i18next';
import { PlusIcon } from '../../../components/icons';
import { getFAQCategoryLabelKey } from '../data/faqData';
import type { FAQEntry } from '../data/faqData';

interface FAQItemProps {
  item: FAQEntry;
  open: boolean;
  onToggle: () => void;
}

/** 单条手风琴问答：点击问题展开/收起回答，+ 号旋转为 × */
export function FAQItem({ item, open, onToggle }: FAQItemProps) {
  const { t } = useTranslation();
  const categoryLabel = t(getFAQCategoryLabelKey(item.category));
  const panelId = `faq-panel-${item.id}`;

  return (
    <div
      className={`overflow-hidden rounded-xl border transition-colors ${
        open
          ? 'border-gold-400/40 bg-[#0d1729]/90'
          : 'border-white/[0.08] bg-[#0d1729]/60 hover:border-white/[0.16]'
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold-400/60"
      >
        <span className="text-[13px] font-semibold text-white">{item.question}</span>
        <span
          aria-hidden="true"
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${
            open
              ? 'rotate-45 border-gold-400/60 bg-gold-400/15 text-gold-200'
              : 'border-white/10 text-cream-400'
          }`}
        >
          <PlusIcon className="h-3.5 w-3.5" />
        </span>
      </button>

      <div
        id={panelId}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
          open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div className="space-y-2 px-4 pb-4 text-[12.5px] leading-relaxed text-cream-300">
            {item.answer.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            {categoryLabel && (
              <p className="pt-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-gold-400/80">
                {categoryLabel}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
