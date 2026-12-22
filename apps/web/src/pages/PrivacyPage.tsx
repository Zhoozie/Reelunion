import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AppNavbar } from '../components/AppNavbar';
import {
  ChevronRightIcon,
  InfoIcon,
  LockIcon,
  ReelIcon,
  SettingsIcon,
  UserIcon,
} from '../components/icons';
import { navigate } from '../hooks/useRouter';
import type { ToastType } from '../hooks/useToast';
import type { GuestIdentity } from '../lib/identity';

interface PrivacyPageProps {
  identity: GuestIdentity;
  onRename: (nickname: string) => void;
  onNotify: (type: ToastType, message: string) => void;
  onNavigateHome: () => void;
  onNavigateCreate: () => void;
  onNavigateJoin: () => void;
}

interface PrivacyBlock {
  type: 'p' | 'ul';
  text?: string;
  items?: string[];
}

interface PrivacySubsection {
  title: string;
  blocks: PrivacyBlock[];
}

interface PrivacySection {
  id: string;
  title: string;
  blocks?: PrivacyBlock[];
  subsections?: PrivacySubsection[];
}

const GLANCE_ITEMS = [
  { icon: UserIcon, titleKey: 'privacy.glance.guestTitle', descKey: 'privacy.glance.guestDesc' },
  { icon: InfoIcon, titleKey: 'privacy.glance.dataTitle', descKey: 'privacy.glance.dataDesc' },
  {
    icon: LockIcon,
    titleKey: 'privacy.glance.protectionTitle',
    descKey: 'privacy.glance.protectionDesc',
  },
  {
    icon: SettingsIcon,
    titleKey: 'privacy.glance.controlTitle',
    descKey: 'privacy.glance.controlDesc',
  },
];

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className="text-base font-bold text-white sm:text-lg">{title}</h2>
      <div className="mt-2.5 space-y-2.5 text-[13px] leading-relaxed text-cream-300">{children}</div>
    </section>
  );
}

function SubSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="pt-1">
      <h3 className="text-[13px] font-semibold text-cream-100 sm:text-sm">{title}</h3>
      <div className="mt-1.5 space-y-2 text-[13px] leading-relaxed text-cream-300">{children}</div>
    </div>
  );
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-1.5 pl-1">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2">
          <span
            aria-hidden="true"
            className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-gold-400/80"
          />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function renderBlocks(blocks: PrivacyBlock[]) {
  return blocks.map((block, index) =>
    block.type === 'ul' ? (
      <BulletList key={index} items={block.items ?? []} />
    ) : (
      <p key={index}>{block.text}</p>
    ),
  );
}

/** 隐私政策页面：从页脚的 Privacy 进入 */
export function PrivacyPage({
  identity,
  onRename,
  onNotify,
  onNavigateHome,
  onNavigateCreate,
  onNavigateJoin,
}: PrivacyPageProps) {
  const { t } = useTranslation();
  const introParagraphs = t('privacy.introParagraphs', { returnObjects: true }) as string[];
  const sections = t('privacy.sections', { returnObjects: true }) as PrivacySection[];

  useEffect(() => {
    document.title = t('meta.privacy');
  }, [t]);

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
        {/* 页面头部 */}
        <header>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/35 bg-gold-400/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-200">
            {t('privacy.badge')}
          </span>
          <h1 className="mt-4 font-serif text-[clamp(2rem,4vw,2.8rem)] font-semibold leading-tight text-white">
            {t('privacy.title')}
          </h1>
          <p className="mt-1 text-lg text-cream-200">{t('privacy.subtitle')}</p>
          <p className="mt-2 max-w-[640px] text-[13px] leading-relaxed text-cream-400">
            {t('privacy.intro')}
          </p>
          <p className="mt-1.5 text-xs text-cream-500">{t('privacy.lastUpdated')}</p>
        </header>

        {/* Your Privacy at a Glance */}
        <section className="mt-9">
          <h2 className="flex items-center gap-2 text-base font-bold text-white">
            <span className="flex h-6 w-6 items-center justify-center rounded-full border border-gold-400/35 bg-gold-400/10 text-gold-300">
              <LockIcon className="h-3 w-3" />
            </span>
            {t('privacy.glanceTitle')}
          </h2>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            {GLANCE_ITEMS.map(({ icon: Icon, titleKey, descKey }) => (
              <div key={titleKey}>
                <Icon className="h-4 w-4 text-gold-400" />
                <h3 className="mt-2 text-sm font-bold text-white">{t(titleKey)}</h3>
                <p className="mt-1 text-xs leading-relaxed text-cream-400">{t(descKey)}</p>
              </div>
            ))}
          </div>
        </section>

        {/* On This Page */}
        <nav
          aria-label={t('privacy.tocAria')}
          className="mt-9 rounded-2xl border border-white/[0.07] bg-[#0d1729]/70 p-4 backdrop-blur-md"
        >
          <h2 className="text-sm font-bold text-white">{t('privacy.tocTitle')}</h2>
          <ol className="mt-2.5 space-y-1">
            {sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[12.5px] text-cream-300 transition hover:bg-white/[0.05] hover:text-gold-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
                >
                  <ChevronRightIcon className="h-3 w-3 shrink-0 text-gold-400/70" />
                  {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {/* 正文 */}
        <article className="mt-9 space-y-8">
          <div className="space-y-2.5 text-[13px] leading-relaxed text-cream-300">
            {introParagraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>

          {sections.map((section) => (
            <Section key={section.id} id={section.id} title={section.title}>
              {section.blocks && renderBlocks(section.blocks)}
              {section.subsections?.map((subsection) => (
                <SubSection key={subsection.title} title={subsection.title}>
                  {renderBlocks(subsection.blocks)}
                </SubSection>
              ))}
            </Section>
          ))}

          <div className="border-t border-white/[0.07] pt-6 text-center">
            <p className="flex items-center justify-center gap-2 text-sm font-extrabold uppercase tracking-[0.2em] text-gold-300">
              <ReelIcon className="h-5 w-5" />
              Reelunion
            </p>
            <p className="mt-1.5 font-serif text-xs italic text-cream-400">
              {t('privacy.closingTagline')}
            </p>
          </div>
        </article>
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
              className="font-semibold text-cream-300 transition hover:text-gold-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
            >
              {t('common.about')}
            </button>
            <span className="font-semibold text-gold-300" aria-current="page">
              {t('common.privacy')}
            </span>
            <button
              type="button"
              onClick={() => navigate('/faq')}
              className="font-medium text-cream-300 transition hover:text-gold-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
            >
              {t('common.faq')}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
