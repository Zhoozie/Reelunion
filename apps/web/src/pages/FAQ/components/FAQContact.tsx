import { useTranslation } from 'react-i18next';
import { ArrowRightIcon } from '../../../components/icons';

/** 底部联系支持区域 */
export function FAQContact() {
  const { t } = useTranslation();

  return (
    <section className="mt-10 flex flex-col items-center border-t border-white/[0.07] pt-7 text-center">
      <h2 className="text-base font-bold text-white">{t('faq.contactTitle')}</h2>
      <p className="mt-1.5 text-xs text-cream-400">{t('faq.contactDesc')}</p>
      <a
        href="mailto:Zhoozie@163.com?subject=Reelunion%20Support"
        className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-gold-400/45 bg-gold-400/10 px-4 py-1.5 text-xs font-semibold text-gold-100 transition hover:border-gold-300/70 hover:bg-gold-400/20 hover:text-gold-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
      >
        {t('faq.contactButton')}
        <ArrowRightIcon className="h-3.5 w-3.5" />
      </a>
    </section>
  );
}
