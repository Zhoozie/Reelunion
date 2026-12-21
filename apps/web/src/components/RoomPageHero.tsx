import { ClapperMark } from './Hero';

interface RoomPageHeroProps {
  title: string;
  tagline: string;
  subtitle: string;
}

/** 创建房间 / 加入房间页面共用的标题区 */
export function RoomPageHero({ title, tagline, subtitle }: RoomPageHeroProps) {
  return (
    <section
      className="flex w-full flex-col items-center text-center"
      aria-labelledby="room-page-title"
    >
      <ClapperMark className="h-[clamp(44px,10vh,72px)] w-auto drop-shadow-[0_12px_26px_rgba(242,184,102,0.32)]" />

      <h1
        id="room-page-title"
        className="mt-[clamp(2px,1vh,8px)] bg-linear-to-b from-white via-[#fff2d8] to-gold-300 bg-clip-text pb-1 text-[clamp(2.1rem,min(5.4vw,8vh),3.5rem)] font-extrabold leading-[0.98] tracking-[-0.03em] text-transparent drop-shadow-[0_14px_36px_rgba(0,0,0,0.55)]"
      >
        {title}
      </h1>

      <div className="mt-[clamp(4px,1vh,10px)] flex w-full max-w-[620px] items-center justify-center gap-3 sm:gap-4">
        <span className="h-px flex-1 bg-linear-to-r from-transparent to-gold-400/60" />
        <p className="whitespace-nowrap text-[clamp(0.82rem,min(1.9vw,3.2vh),1.5rem)] font-semibold italic tracking-wide text-gold-100/95 [text-shadow:0_4px_24px_rgba(0,0,0,0.55)]">
          {tagline}
        </p>
        <span className="h-px flex-1 bg-linear-to-l from-transparent to-gold-400/60" />
      </div>

      <p className="mt-[clamp(4px,1.2vh,10px)] text-[clamp(0.82rem,min(1.3vw,2.4vh),1rem)] tracking-[0.08em] text-cream-300">
        {subtitle}
      </p>
    </section>
  );
}
