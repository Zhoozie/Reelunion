import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import zhCN from '../locales/zh-CN/translation.json';
import enUS from '../locales/en-US/translation.json';

export type AppLanguage = 'zh-CN' | 'en-US';

export const LANGUAGE_STORAGE_KEY = 'reelunion.lang';

export const SUPPORTED_LANGUAGES: ReadonlyArray<{ code: AppLanguage; labelKey: string }> = [
  { code: 'zh-CN', labelKey: 'language.zh-CN' },
  { code: 'en-US', labelKey: 'language.en-US' },
];

function isAppLanguage(value: unknown): value is AppLanguage {
  return value === 'zh-CN' || value === 'en-US';
}

function readStoredLanguage(): AppLanguage {
  try {
    const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isAppLanguage(stored)) return stored;
  } catch {
    // 本地存储不可用时使用默认语言
  }
  return 'zh-CN';
}

const initialLanguage = readStoredLanguage();

void i18n.use(initReactI18next).init({
  resources: {
    'zh-CN': { translation: zhCN },
    'en-US': { translation: enUS },
  },
  lng: initialLanguage,
  fallbackLng: 'zh-CN',
  supportedLngs: ['zh-CN', 'en-US'],
  interpolation: {
    escapeValue: false,
  },
});

function syncDocumentLanguage(language: string): void {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // 忽略存储失败
  }
  document.documentElement.lang = language;
}

syncDocumentLanguage(initialLanguage);
i18n.on('languageChanged', syncDocumentLanguage);

export default i18n;
