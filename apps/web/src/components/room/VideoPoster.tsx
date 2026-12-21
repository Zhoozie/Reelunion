import { FilmIcon } from '../icons';

interface VideoPosterProps {
  isDemo: boolean;
  className?: string;
}

/** 视频缩略图：演示视频为冰雪城堡海报插画，真实视频为渐变占位 */
export function VideoPoster({ isDemo, className }: VideoPosterProps) {
  if (!isDemo) {
    return (
      <div
        className={`flex items-center justify-center bg-linear-to-br from-[#2a3a70] via-[#3b3270] to-[#8a4a3a] text-white/80 ${className ?? ''}`}
      >
        <FilmIcon className="h-1/2 w-1/2 max-h-5 max-w-5" />
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-[#17337a] ${className ?? ''}`}>
      <svg viewBox="0 0 112 72" className="h-full w-full" role="presentation" aria-hidden="true">
        <defs>
          <linearGradient id="poster-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#17337a" />
            <stop offset="0.5" stopColor="#3f7fd0" />
            <stop offset="0.82" stopColor="#9fc8f2" />
            <stop offset="1" stopColor="#e3f1ff" />
          </linearGradient>
          <linearGradient id="poster-castle" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4a6fbe" />
            <stop offset="1" stopColor="#16295f" />
          </linearGradient>
        </defs>
        <rect width="112" height="72" fill="url(#poster-sky)" />
        <g fill="#ffffff" opacity="0.85">
          <circle cx="14" cy="12" r="1.2" />
          <circle cx="28" cy="22" r="0.9" />
          <circle cx="98" cy="14" r="1.1" />
          <circle cx="88" cy="28" r="0.8" />
          <circle cx="20" cy="36" r="0.8" />
          <circle cx="104" cy="38" r="1" />
        </g>
        <path
          d="M0 60 C 16 52 30 56 46 58 C 60 60 74 52 92 54 C 100 55 106 57 112 56 V72 H0 Z"
          fill="#0d1f4d"
        />
        <g fill="url(#poster-castle)">
          <rect x="44" y="34" width="26" height="24" />
          <rect x="38" y="28" width="8" height="30" />
          <rect x="68" y="28" width="8" height="30" />
          <rect x="51" y="20" width="12" height="38" />
        </g>
        <path d="M38 28 42 16 46 28 Z" fill="#5a82d4" />
        <path d="M68 28 72 16 76 28 Z" fill="#5a82d4" />
        <path d="M51 20 57 6 63 20 Z" fill="#6b93e2" />
        <path d="M57 6 V0.5" stroke="#dbe9ff" strokeWidth="1.2" />
        <g fill="#ffd98a">
          <rect x="55.5" y="28" width="3" height="4.5" rx="1" />
          <rect x="55.5" y="38" width="3" height="4.5" rx="1" opacity="0.8" />
          <rect x="47" y="40" width="2.5" height="4" rx="1" opacity="0.85" />
          <rect x="64.5" y="40" width="2.5" height="4" rx="1" opacity="0.85" />
        </g>
      </svg>
    </div>
  );
}
