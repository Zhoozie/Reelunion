import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES } from '../i18n';
import type { AppLanguage } from '../i18n';
import { CheckIcon, GlobeIcon } from './icons';

/** 顶部导航语言切换：地球图标 + 简体中文 / English 下拉菜单 */
export function LanguageMenu() {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const currentLanguage: AppLanguage = i18n.resolvedLanguage === 'en-US' ? 'en-US' : 'zh-CN';

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      triggerRef.current?.focus();
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleSelect = (language: AppLanguage) => {
    if (language !== currentLanguage) {
      void i18n.changeLanguage(language);
    }
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={t('language.switch')}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="language-menu-panel"
        title={t('language.switch')}
        className="flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.06] bg-white/[0.04] text-cream-200 transition hover:border-gold-400/35 hover:bg-white/[0.08] hover:text-gold-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
      >
        <GlobeIcon className="h-[18px] w-[18px]" />
      </button>

      {open && (
        <div
          id="language-menu-panel"
          role="menu"
          aria-label={t('language.label')}
          className="animate-menu-in absolute right-0 top-[calc(100%+12px)] z-40 w-44 origin-top-right rounded-xl border border-white/10 bg-[#0d1729]/95 p-1.5 shadow-[0_28px_60px_-16px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl"
        >
          {SUPPORTED_LANGUAGES.map((language) => {
            const active = language.code === currentLanguage;
            return (
              <button
                key={language.code}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => handleSelect(language.code)}
                className={`flex h-9 w-full items-center justify-between gap-2 rounded-lg px-2.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60 ${
                  active
                    ? 'bg-gold-400/[0.12] text-gold-100'
                    : 'text-cream-200 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                <span>{t(language.labelKey)}</span>
                {active && <CheckIcon className="h-3.5 w-3.5 shrink-0 text-gold-300" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
