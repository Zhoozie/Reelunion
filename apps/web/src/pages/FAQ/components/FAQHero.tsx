import { useTranslation } from 'react-i18next';

/** FAQ 页面头部：Help Center 徽章 + 标题 + 副标题 */
export function FAQHero() {
  const { t } = useTranslation();

  return (
    <header className="flex flex-col items-center text-center">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/35 bg-gold-400/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-200">
        {t('faq.heroBadge')}
      </span>
      <h1 className="mt-3.5 font-serif text-[clamp(1.9rem,4vw,2.6rem)] font-semibold leading-tight text-white">
        {t('faq.heroTitle')}
      </h1>
      <p className="mt-2 text-[13px] text-cream-400">{t('faq.heroSubtitle')}</p>
    </header>
  );
}
