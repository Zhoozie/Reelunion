import { useTranslation } from 'react-i18next';

export function Hero() {
  const { t } = useTranslation();

  return (
    <section className="flex w-full flex-col items-center text-center" aria-labelledby="hero-title">
      <ClapperMark />

      <h1
        id="hero-title"
        className="mt-[clamp(2px,1vh,10px)] bg-linear-to-b from-white via-[#fff2d8] to-gold-300 bg-clip-text pb-1 text-[clamp(2.9rem,min(8.6vw,12.5vh),6rem)] font-extrabold leading-[0.95] tracking-[-0.035em] text-transparent drop-shadow-[0_14px_36px_rgba(0,0,0,0.55)]"
      >
        Reelunion
      </h1>

      <p className="mt-[clamp(4px,1.2vh,12px)] text-[clamp(1.1rem,min(2.7vw,4.6vh),1.95rem)] font-semibold italic tracking-wide text-gold-100/95 [text-shadow:0_4px_24px_rgba(0,0,0,0.55)]">
        {t('common.tagline')}
      </p>

      <p className="mt-[clamp(6px,1.6vh,12px)] text-[clamp(0.92rem,min(1.5vw,2.9vh),1.08rem)] tracking-[0.08em] text-cream-300">
        {t('home.hero.subtitle')}
      </p>

      <p className="mt-[clamp(6px,1.6vh,14px)] hidden max-w-[620px] text-[13px] leading-relaxed text-balance text-cream-400/80 sm:block">
        {t('home.hero.description')}
      </p>
    </section>
  );
}

/** 品牌场记板标识 */
export function ClapperMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 128 112"
      fill="none"
      className={
        className ??
        'h-[clamp(56px,11vh,88px)] w-auto drop-shadow-[0_12px_26px_rgba(242,184,102,0.32)]'
      }
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="hero-clap-body"
          x1="64"
          y1="46"
          x2="64"
          y2="100"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#ffe8bc" />
          <stop offset="0.55" stopColor="#f3ba69" />
          <stop offset="1" stopColor="#cc8834" />
        </linearGradient>
        <linearGradient
          id="hero-clap-ring"
          x1="8"
          y1="72"
          x2="120"
          y2="54"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#f9d08c" stopOpacity="0.15" />
          <stop offset="0.5" stopColor="#f2b866" />
          <stop offset="1" stopColor="#f9d08c" stopOpacity="0.2" />
        </linearGradient>
        <clipPath id="hero-clap-top-clip">
          <rect x="26" y="31" width="78" height="15" rx="4" />
        </clipPath>
        <clipPath id="hero-clap-ring-front">
          <rect x="0" y="68" width="128" height="44" />
        </clipPath>
      </defs>

      {/* 环绕轨道（后半） */}
      <ellipse
        cx="64"
        cy="68"
        rx="54"
        ry="20"
        transform="rotate(-12 64 68)"
        stroke="url(#hero-clap-ring)"
        strokeWidth="2.6"
      />

      {/* 场记板主体 */}
      <rect x="26" y="46" width="76" height="50" rx="7" fill="url(#hero-clap-body)" />
      <rect
        x="26"
        y="46"
        width="76"
        height="50"
        rx="7"
        stroke="#fff3d8"
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />

      {/* 场记板顶部（微微翘起） */}
      <g transform="rotate(-10 26 48)">
        <rect x="26" y="31" width="78" height="15" rx="4" fill="#f9d08c" />
        <g clipPath="url(#hero-clap-top-clip)" fill="#2f1c08">
          <rect x="42" y="31" width="14" height="15" />
          <rect x="70" y="31" width="14" height="15" />
          <rect x="96" y="31" width="10" height="15" />
        </g>
      </g>

      {/* 播放三角 */}
      <path
        d="M55 59 L55 83 L77 71 Z"
        fill="#2a1805"
        stroke="#2a1805"
        strokeWidth="4"
        strokeLinejoin="round"
      />

      {/* 环绕轨道（前半，压在主体上形成环绕感） */}
      <g clipPath="url(#hero-clap-ring-front)">
        <ellipse
          cx="64"
          cy="68"
          rx="54"
          ry="20"
          transform="rotate(-12 64 68)"
          stroke="url(#hero-clap-ring)"
          strokeWidth="2.6"
        />
      </g>

      {/* 星芒 */}
      <path
        d="M17 16c.7 4.6 1.8 5.7 6.4 6.4-4.6.7-5.7 1.8-6.4 6.4-.7-4.6-1.8-5.7-6.4-6.4 4.6-.7 5.7-1.8 6.4-6.4Z"
        fill="#f9d08c"
      />
      <path
        d="M106 6c.9 5.8 2.3 7.2 8.1 8.1-5.8.9-7.2 2.3-8.1 8.1-.9-5.8-2.3-7.2-8.1-8.1 5.8-.9 7.2-2.3 8.1-8.1Z"
        fill="#f9d08c"
      />
      <path
        d="M119 36c.5 3.2 1.3 4 4.5 4.5-3.2.5-4 1.3-4.5 4.5-.5-3.2-1.3-4-4.5-4.5 3.2-.5 4-1.3 4.5-4.5Z"
        fill="#f2b866"
      />
    </svg>
  );
}
