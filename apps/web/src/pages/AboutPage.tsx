import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AppNavbar } from '../components/AppNavbar';
import {
  ArrowRightIcon,
  ChatIcon,
  ChevronRightIcon,
  ClapperIcon,
  LockIcon,
  PlayIcon,
  PlusCircleIcon,
  ReelIcon,
  SendIcon,
  SyncIcon,
} from '../components/icons';
import { navigate } from '../hooks/useRouter';
import type { ToastType } from '../hooks/useToast';
import type { GuestIdentity } from '../lib/identity';

interface AboutPageProps {
  identity: GuestIdentity;
  onRename: (nickname: string) => void;
  onNotify: (type: ToastType, message: string) => void;
  onNavigateHome: () => void;
  onNavigateCreate: () => void;
  onNavigateJoin: () => void;
}

const FEATURES = [
  {
    icon: SyncIcon,
    titleKey: 'about.oneRoom.features.syncTitle',
    descKey: 'about.oneRoom.features.syncDesc',
  },
  {
    icon: LockIcon,
    titleKey: 'about.oneRoom.features.privateTitle',
    descKey: 'about.oneRoom.features.privateDesc',
  },
  {
    icon: ClapperIcon,
    titleKey: 'about.oneRoom.features.playlistTitle',
    descKey: 'about.oneRoom.features.playlistDesc',
  },
  {
    icon: ChatIcon,
    titleKey: 'about.oneRoom.features.chatTitle',
    descKey: 'about.oneRoom.features.chatDesc',
  },
];

const STEPS = [
  {
    step: '1',
    icon: ClapperIcon,
    titleKey: 'about.howItWorks.step1Title',
    descKey: 'about.howItWorks.step1Desc',
  },
  {
    step: '2',
    icon: SendIcon,
    titleKey: 'about.howItWorks.step2Title',
    descKey: 'about.howItWorks.step2Desc',
  },
  {
    step: '3',
    icon: PlayIcon,
    titleKey: 'about.howItWorks.step3Title',
    descKey: 'about.howItWorks.step3Desc',
  },
];

/** 章节标题：金色竖条 + 文字 */
function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-2.5">
      <span aria-hidden="true" className="h-4 w-[3px] rounded-full bg-gold-400" />
      <span className="text-xs font-semibold tracking-wide text-cream-100 sm:text-[13px]">
        {children}
      </span>
    </div>
  );
}

/** Hero 右侧：影院银幕与观众剪影 */
function HeroCinemaArt() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] shadow-[0_30px_80px_-30px_rgba(0,0,0,0.95)]">
      <svg viewBox="0 0 640 360" className="h-full w-full" role="presentation">
        <defs>
          <linearGradient id="about-hero-bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0b1222" />
            <stop offset="1" stopColor="#1a0f16" />
          </linearGradient>
          <linearGradient id="about-hero-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1c2a5e" />
            <stop offset="0.5" stopColor="#7a4f7a" />
            <stop offset="0.82" stopColor="#e0956a" />
            <stop offset="1" stopColor="#f3b77e" />
          </linearGradient>
          <radialGradient id="about-hero-glow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#ffd9a0" stopOpacity="0.55" />
            <stop offset="1" stopColor="#ffd9a0" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="about-seat" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3a1620" />
            <stop offset="1" stopColor="#120a12" />
          </linearGradient>
          <linearGradient id="about-beam" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffe6b8" stopOpacity="0.28" />
            <stop offset="1" stopColor="#ffe6b8" stopOpacity="0" />
          </linearGradient>
        </defs>

        <rect width="640" height="360" fill="url(#about-hero-bg)" />
        <ellipse cx="400" cy="150" rx="300" ry="150" fill="url(#about-hero-glow)" />

        {/* 银幕 */}
        <g>
          <rect x="112" y="26" width="480" height="196" rx="10" fill="#0a0d18" />
          <rect x="122" y="34" width="460" height="180" rx="6" fill="url(#about-hero-sky)" />
          <circle cx="492" cy="82" r="20" fill="#f6ecd9" opacity="0.92" />
          <path
            d="M300 214 V150 l16 -34 16 34 v64 Z M262 214 v-44 h16 v44 Z M338 214 v-44 h16 v44 Z"
            fill="#1b1f4a"
            opacity="0.85"
          />
          <path d="M332 116 v-26 l22 8 -22 9 Z" fill="#f2b866" />
          <path
            d="M122 214 C 200 186 300 190 380 200 C 460 208 540 190 582 198 V 214 Z"
            fill="#1d1a44"
            opacity="0.9"
          />
        </g>

        {/* 光束 */}
        <path d="M0 0 L 150 0 L 520 250 L 280 300 Z" fill="url(#about-beam)" />

        {/* 观众剪影 */}
        <g fill="#070a13">
          <circle cx="292" cy="206" r="22" />
          <path d="M248 300 C 250 250 270 228 292 228 C 314 228 334 250 336 300 Z" />
          <circle cx="388" cy="212" r="20" />
          <path d="M348 300 C 350 256 368 236 388 236 C 408 236 426 256 428 300 Z" />
          <path d="M380 196 C 396 214 414 224 432 228 C 410 232 392 222 380 196 Z" fill="#0c0f1c" />
        </g>
        {/* 剪影边缘暖光 */}
        <path
          d="M248 300 C 250 250 270 228 292 228"
          stroke="#f2b866"
          strokeOpacity="0.35"
          strokeWidth="2"
          fill="none"
        />
        <path
          d="M348 300 C 350 256 368 236 388 236"
          stroke="#f2b866"
          strokeOpacity="0.3"
          strokeWidth="2"
          fill="none"
        />

        {/* 前排座椅 */}
        <g fill="url(#about-seat)">
          <path d="M0 360 V316 a44 30 0 0 1 88 0 V360 Z" />
          <path d="M96 360 V320 a44 30 0 0 1 88 0 V360 Z" />
          <path d="M192 360 V316 a44 30 0 0 1 88 0 V360 Z" />
          <path d="M288 360 V320 a44 30 0 0 1 88 0 V360 Z" />
          <path d="M384 360 V316 a44 30 0 0 1 88 0 V360 Z" />
          <path d="M480 360 V320 a44 30 0 0 1 88 0 V360 Z" />
          <path d="M572 360 V318 a40 28 0 0 1 68 0 V360 Z" />
        </g>
        <rect y="348" width="640" height="12" fill="#08060c" opacity="0.85" />
      </svg>
    </div>
  );
}

/** Our Story 右侧：爆米花与暖光影院 */
function StoryArt() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] shadow-[0_24px_60px_-26px_rgba(0,0,0,0.95)]">
      <svg viewBox="0 0 560 260" className="h-full w-full" role="presentation">
        <defs>
          <linearGradient id="story-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#141a2e" />
            <stop offset="0.55" stopColor="#2a1a22" />
            <stop offset="1" stopColor="#0b0d16" />
          </linearGradient>
          <radialGradient id="story-bokeh" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#ffd9a0" stopOpacity="0.55" />
            <stop offset="1" stopColor="#ffd9a0" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="story-screen" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffe2b0" />
            <stop offset="1" stopColor="#d98a5a" />
          </linearGradient>
          <linearGradient id="story-bucket" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f4efe6" />
            <stop offset="1" stopColor="#cfc6b8" />
          </linearGradient>
        </defs>
        <rect width="560" height="260" fill="url(#story-bg)" />
        {/* 远处银幕 */}
        <rect x="330" y="28" width="190" height="104" rx="8" fill="url(#story-screen)" opacity="0.9" />
        <rect x="330" y="28" width="190" height="104" rx="8" fill="none" stroke="#fff3dc" strokeOpacity="0.35" strokeWidth="2" />
        <ellipse cx="425" cy="80" rx="150" ry="90" fill="url(#story-bokeh)" />
        {/* 暖色光斑 */}
        <g fill="#ffd08a">
          <circle cx="90" cy="46" r="5" opacity="0.7" />
          <circle cx="150" cy="72" r="3.5" opacity="0.55" />
          <circle cx="210" cy="40" r="4" opacity="0.6" />
          <circle cx="268" cy="66" r="3" opacity="0.5" />
          <circle cx="120" cy="112" r="2.5" opacity="0.45" />
          <circle cx="240" cy="104" r="3" opacity="0.4" />
        </g>
        {/* 影院座椅剪影 */}
        <path
          d="M0 260 V206 a52 34 0 0 1 104 0 V260 Z M116 260 V210 a52 34 0 0 1 104 0 V260 Z M232 260 V206 a52 34 0 0 1 104 0 V260 Z M348 260 V210 a52 34 0 0 1 104 0 V260 Z M464 260 V208 a48 32 0 0 1 96 0 V260 Z"
          fill="#0d0a12"
          opacity="0.9"
        />
        {/* 爆米花桶 */}
        <g transform="translate(96 116)">
          <path d="M10 26 L 92 26 L 82 124 L 20 124 Z" fill="url(#story-bucket)" />
          <path d="M28 26 L 36 26 L 32 124 L 24 124 Z" fill="#c9483b" opacity="0.85" />
          <path d="M56 26 L 64 26 L 60 124 L 52 124 Z" fill="#c9483b" opacity="0.85" />
          <path d="M80 26 L 88 26 L 80 124 L 72 124 Z" fill="#c9483b" opacity="0.85" />
          <g fill="#ffe8b8">
            <circle cx="26" cy="16" r="13" />
            <circle cx="46" cy="8" r="14" />
            <circle cx="66" cy="14" r="13" />
            <circle cx="84" cy="12" r="11" />
            <circle cx="36" cy="22" r="11" />
            <circle cx="56" cy="20" r="12" />
            <circle cx="76" cy="22" r="10" />
          </g>
        </g>
      </svg>
    </div>
  );
}

/** 产品界面缩略示意图 */
function ProductMockup() {
  const { t } = useTranslation();

  return (
    <div className="rounded-xl border border-white/10 bg-[#0a1322] p-2 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.95)]">
      <div className="grid grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] gap-2">
        <div className="flex flex-col gap-2">
          {/* 播放器 */}
          <div className="relative aspect-video overflow-hidden rounded-lg bg-[linear-gradient(160deg,#2b3a7a_0%,#a0648a_55%,#f2a774_100%)]">
            <div className="absolute inset-x-0 bottom-0 flex items-center gap-1 bg-black/55 px-1.5 py-1">
              <span className="h-1.5 w-1.5 rounded-full bg-white/85" />
              <span className="h-[3px] flex-1 rounded-full bg-white/25">
                <span className="block h-full w-1/3 rounded-full bg-gold-400" />
              </span>
              <span className="text-[6px] tabular-nums text-white/80">02:17</span>
            </div>
          </div>
          {/* 播放列表 */}
          <div className="rounded-lg border border-white/[0.07] bg-white/[0.03] p-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[7px] font-bold text-white">
                {t('about.mockup.playlist')}
              </span>
              <span className="rounded-full bg-gold-400/20 px-1.5 text-[6px] font-bold text-gold-200">
                {t('about.mockup.addVideo')}
              </span>
            </div>
            <div className="mt-1 space-y-1">
              {[
                { name: 'Flower', meta: 'MP4 · 5 sec', playing: true },
                { name: 'Forest', meta: 'MP4 · 2 min', playing: false },
                { name: 'Ocean', meta: 'MP4 · 3 min', playing: false },
              ].map((item) => (
                <div
                  key={item.name}
                  className={`flex items-center gap-1.5 rounded-md px-1 py-0.5 ${
                    item.playing ? 'bg-white/[0.07]' : ''
                  }`}
                >
                  <span
                    className={`h-3.5 w-6 shrink-0 rounded-sm ${
                      item.playing
                        ? 'bg-[linear-gradient(140deg,#f5b26a,#8a4a6a)]'
                        : 'bg-[linear-gradient(140deg,#3f6a7a,#1c2a4a)]'
                    }`}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[6.5px] font-semibold text-white">
                      {item.name}
                    </span>
                    <span className="block truncate text-[5.5px] text-cream-500">{item.meta}</span>
                  </span>
                  <span
                    className={`text-[5.5px] font-semibold ${
                      item.playing ? 'text-gold-300' : 'text-cream-500'
                    }`}
                  >
                    {item.playing ? t('about.mockup.playing') : t('about.mockup.queued')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          {/* 成员 */}
          <div className="rounded-lg border border-white/[0.07] bg-white/[0.03] p-1.5">
            <p className="text-[7px] font-bold text-white">{t('about.mockup.members')}</p>
            <div className="mt-1 space-y-1">
              {[
                { name: t('about.mockup.you'), color: 'bg-[#3ea98d]' },
                { name: 'Alice', color: 'bg-[#b9679a]' },
                { name: 'Bob', color: 'bg-[#3f82e6]' },
              ].map((member) => (
                <div key={member.name} className="flex items-center gap-1">
                  <span
                    className={`flex h-3 w-3 items-center justify-center rounded-full text-[5px] font-bold text-white ${member.color}`}
                  >
                    {member.name[0]}
                  </span>
                  <span className="text-[6px] text-cream-200">{member.name}</span>
                </div>
              ))}
            </div>
          </div>
          {/* 聊天 */}
          <div className="flex-1 rounded-lg border border-white/[0.07] bg-white/[0.03] p-1.5">
            <p className="text-[7px] font-bold text-white">{t('about.mockup.chat')}</p>
            <div className="mt-1 space-y-1">
              <div className="flex items-start gap-1">
                <span className="flex h-3 w-3 shrink-0 items-center justify-center rounded-full bg-[#b9679a] text-[5px] font-bold text-white">
                  A
                </span>
                <span className="rounded-md rounded-tl-none bg-white/[0.08] px-1 py-0.5 text-[5.5px] leading-snug text-cream-200">
                  {t('about.mockup.chatMessage1')}
                </span>
              </div>
              <div className="flex items-start gap-1">
                <span className="flex h-3 w-3 shrink-0 items-center justify-center rounded-full bg-[#3f82e6] text-[5px] font-bold text-white">
                  B
                </span>
                <span className="rounded-md rounded-tl-none bg-white/[0.08] px-1 py-0.5 text-[5.5px] leading-snug text-cream-200">
                  {t('about.mockup.chatMessage2')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** 哲学章节左侧：影院光束与座椅 */
function TheaterArt() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] shadow-[0_24px_60px_-26px_rgba(0,0,0,0.95)]">
      <svg viewBox="0 0 560 300" className="h-full w-full" role="presentation">
        <defs>
          <linearGradient id="theater-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#141020" />
            <stop offset="0.5" stopColor="#241018" />
            <stop offset="1" stopColor="#0a0810" />
          </linearGradient>
          <linearGradient id="theater-beam" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffe3b3" stopOpacity="0.5" />
            <stop offset="1" stopColor="#ffe3b3" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="theater-seat" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4a1c24" />
            <stop offset="1" stopColor="#140a10" />
          </linearGradient>
        </defs>
        <rect width="560" height="300" fill="url(#theater-bg)" />
        {/* 放映光束 */}
        <path d="M560 0 L 430 0 L 60 260 L 260 300 Z" fill="url(#theater-beam)" />
        <circle cx="470" cy="26" r="6" fill="#ffe9c2" opacity="0.9" />
        {/* 座椅排 */}
        <g fill="url(#theater-seat)">
          <path d="M-10 300 V228 a56 38 0 0 1 112 0 V300 Z" />
          <path d="M110 300 V232 a56 38 0 0 1 112 0 V300 Z" />
          <path d="M230 300 V228 a56 38 0 0 1 112 0 V300 Z" />
          <path d="M350 300 V232 a56 38 0 0 1 112 0 V300 Z" />
          <path d="M470 300 V228 a56 38 0 0 1 112 0 V300 Z" />
        </g>
        <g fill="#1a0d14" opacity="0.85">
          <path d="M20 300 V262 a40 26 0 0 1 80 0 V300 Z" />
          <path d="M140 300 V264 a40 26 0 0 1 80 0 V300 Z" />
          <path d="M260 300 V262 a40 26 0 0 1 80 0 V300 Z" />
          <path d="M380 300 V264 a40 26 0 0 1 80 0 V300 Z" />
          <path d="M500 300 V262 a40 26 0 0 1 80 0 V300 Z" />
        </g>
        <rect y="286" width="560" height="14" fill="#07050a" opacity="0.9" />
      </svg>
    </div>
  );
}

/** 产品介绍页面：从个人资料面板的 About Reelunion 进入 */
export function AboutPage({
  identity,
  onRename,
  onNotify,
  onNavigateHome,
  onNavigateCreate,
  onNavigateJoin,
}: AboutPageProps) {
  const { t } = useTranslation();

  useEffect(() => {
    document.title = t('meta.about');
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

      <main className="relative z-10 mx-auto w-full max-w-[1120px] flex-1 px-5 pb-12 pt-[clamp(88px,13vh,116px)] sm:px-7">
        {/* Hero */}
        <section className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)]">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/35 bg-gold-400/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-200">
              <ClapperIcon className="h-3.5 w-3.5" />
              {t('about.badge')}
            </span>
            <h1 className="mt-4 font-serif text-[clamp(1.9rem,3.6vw,2.95rem)] font-semibold leading-[1.14] tracking-tight text-white">
              <span className="block whitespace-nowrap">{t('about.heroTitle1')}</span>
              <span className="block whitespace-nowrap italic text-gold-300">
                {t('about.heroTitle2')}
              </span>
            </h1>
            <p className="mt-4 font-serif text-lg italic text-cream-100 sm:text-xl">
              {t('about.tagline')}
            </p>
            <span aria-hidden="true" className="mt-3 block h-px w-16 bg-gold-400/50" />
            <p className="mt-3 max-w-[430px] text-[13px] leading-relaxed text-cream-400">
              {t('about.heroDesc')}
            </p>
          </div>
          <HeroCinemaArt />
        </section>

        {/* Our Story */}
        <section className="mt-14 grid items-center gap-8 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
          <div>
            <SectionTitle>{t('about.story.label')}</SectionTitle>
            <h2 className="mt-3 text-2xl font-bold text-white sm:text-[28px]">
              {t('about.story.title')}
            </h2>
            <div className="mt-3 space-y-2 text-[13px] leading-relaxed text-cream-300">
              <p>{t('about.story.p1')}</p>
              <p>{t('about.story.p2')}</p>
              <p>{t('about.story.p3')}</p>
              <p>{t('about.story.p4')}</p>
            </div>
          </div>
          <StoryArt />
        </section>

        {/* One Room. One Movie. Everyone Together. */}
        <section className="mt-12 rounded-2xl border border-white/[0.07] bg-[#0d1729]/70 p-5 shadow-[0_24px_60px_-28px_rgba(0,0,0,0.9)] backdrop-blur-md sm:p-6">
          <SectionTitle>{t('about.oneRoom.title')}</SectionTitle>
          <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
            <div>
              <p className="text-[13px] leading-relaxed text-cream-300">
                {t('about.oneRoom.desc')}
              </p>
              <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
                {FEATURES.map(({ icon: Icon, titleKey, descKey }) => (
                  <div key={titleKey} className="flex flex-col">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full border border-gold-400/35 bg-gold-400/10 text-gold-300">
                      <Icon className="h-4 w-4" />
                    </span>
                    <h3 className="mt-2.5 text-xs font-bold text-white">{t(titleKey)}</h3>
                    <p className="mt-1 text-[10.5px] leading-relaxed text-cream-400">
                      {t(descKey)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
            <ProductMockup />
          </div>
        </section>

        {/* How It Works */}
        <section className="mt-12">
          <SectionTitle>{t('about.howItWorks.label')}</SectionTitle>
          <div className="mt-4 flex flex-col items-stretch gap-2 lg:flex-row lg:items-center">
            {STEPS.map(({ step, icon: Icon, titleKey, descKey }, index) => (
              <div key={step} className="flex flex-1 items-center gap-2">
                <div className="relative flex flex-1 items-start gap-3 rounded-xl border border-white/[0.07] bg-[#0d1729]/70 p-4">
                  <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold-400/30 bg-gold-400/10 text-gold-300">
                    <Icon className="h-[18px] w-[18px]" />
                    <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-gold-400 text-[9px] font-extrabold text-[#2a1806]">
                      {step}
                    </span>
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-[13px] font-bold text-white">{t(titleKey)}</h3>
                    <p className="mt-1 text-[11px] leading-relaxed text-cream-400">
                      {t(descKey)}
                    </p>
                  </div>
                </div>
                {index < STEPS.length - 1 && (
                  <ChevronRightIcon
                    aria-hidden="true"
                    className="hidden h-4 w-4 shrink-0 text-gold-400/60 lg:block"
                  />
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Our Philosophy */}
        <section className="mt-14 grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <TheaterArt />
          <div>
            <SectionTitle>{t('about.philosophy.label')}</SectionTitle>
            <h2 className="mt-3 font-serif text-2xl font-semibold italic leading-snug text-gold-300 sm:text-[26px]">
              {t('about.philosophy.title')}
            </h2>
            <div className="mt-3 space-y-1.5 text-[13px] leading-relaxed text-cream-300">
              <p>{t('about.philosophy.p1')}</p>
              <p>{t('about.philosophy.p2')}</p>
              <p className="pt-1.5">{t('about.philosophy.p3')}</p>
              <p>{t('about.philosophy.p4')}</p>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto mt-14 flex max-w-[560px] flex-col items-center rounded-2xl border border-white/[0.08] bg-[#0d1729]/80 px-6 pb-6 pt-5 text-center shadow-[0_24px_60px_-28px_rgba(0,0,0,0.9)] backdrop-blur-md">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-gold-400/35 bg-gold-400/10 text-gold-300">
            <ClapperIcon className="h-[18px] w-[18px]" />
          </span>
          <h2 className="mt-3 text-lg font-bold text-white sm:text-xl">{t('about.cta.title')}</h2>
          <p className="mt-1.5 text-xs text-cream-400">{t('about.cta.desc')}</p>
          <button
            type="button"
            onClick={onNavigateCreate}
            className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-linear-to-r from-[#ffe1a6] via-[#f5bd68] to-[#e19b40] px-6 text-sm font-extrabold text-[#2a1806] shadow-[0_16px_34px_-14px_rgba(227,160,74,0.75),inset_0_1px_0_rgba(255,255,255,0.6)] transition hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-200 focus-visible:ring-offset-2 focus-visible:ring-offset-night-950 active:translate-y-0"
          >
            <PlusCircleIcon className="h-4 w-4" />
            {t('about.cta.button')}
            <ArrowRightIcon className="h-4 w-4" />
          </button>
        </section>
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
            <span className="font-semibold text-gold-300">{t('common.about')}</span>
            <button
              type="button"
              onClick={() => navigate('/privacy')}
              className="font-medium text-cream-300 transition hover:text-gold-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
            >
              {t('common.privacy')}
            </button>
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
