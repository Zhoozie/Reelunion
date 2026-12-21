/**
 * 首页影院氛围背景：银幕、放映光束、幕布、壁灯、丝绒座椅与前景道具。
 * 全部由静态 CSS / SVG 构成，不使用复杂动画，避免影响首页加载性能。
 */

const SEAT_ROWS = [
  { count: 13, width: 104, gap: 14, top: 118, radius: 40, fill: 'url(#seat-far)', rimOpacity: 0.08 },
  { count: 11, width: 138, gap: 18, top: 190, radius: 48, fill: 'url(#seat-mid)', rimOpacity: 0.15 },
  { count: 9, width: 184, gap: 22, top: 266, radius: 56, fill: 'url(#seat-near)', rimOpacity: 0.24 },
] as const;

const SEAT_VIEW_WIDTH = 1440;
const SEAT_VIEW_HEIGHT = 420;

const POPCORN_KERNELS = [
  { cx: 64, cy: 96, r: 17 },
  { cx: 86, cy: 84, r: 19 },
  { cx: 110, cy: 80, r: 20 },
  { cx: 134, cy: 86, r: 18 },
  { cx: 150, cy: 98, r: 14 },
  { cx: 72, cy: 74, r: 13 },
  { cx: 98, cy: 66, r: 15 },
  { cx: 122, cy: 62, r: 14 },
  { cx: 142, cy: 72, r: 11 },
  { cx: 58, cy: 84, r: 10 },
  { cx: 112, cy: 98, r: 15 },
];

export function CinemaBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* 深蓝黑基底 */}
      <div className="absolute inset-0 bg-[radial-gradient(120%_85%_at_50%_-8%,#1c3359_0%,#0e1c35_34%,#070e1c_62%,#04070f_100%)]" />

      {/* 放映光束 */}
      <div className="cinema-beam absolute left-1/2 top-0 h-[76vh] w-[130vw] -translate-x-1/2" />
      <div className="cinema-beam-soft absolute left-1/2 top-0 h-[92vh] w-[150vw] -translate-x-1/2" />

      {/* 两侧幕布 */}
      <div className="cinema-curtain absolute left-0 top-0 h-[72vh] w-[17vw] max-w-[220px]" />
      <div className="cinema-curtain absolute right-0 top-0 h-[72vh] w-[17vw] max-w-[220px] -scale-x-100" />

      {/* 壁灯 */}
      <WallLamp className="left-[2.4vw] top-[23vh]" />
      <WallLamp className="right-[2.4vw] top-[23vh]" />

      {/* 影院银幕 */}
      <CinemaScreen />

      {/* 观众席 */}
      <CinemaSeats />

      {/* 前景道具 */}
      <PopcornBucket />
      <DrinkCup />

      {/* 胶片颗粒与暗角 */}
      <div className="cinema-grain absolute inset-0" />
      <div className="absolute inset-0 bg-[radial-gradient(115%_95%_at_50%_42%,transparent_48%,rgba(2,5,11,0.62)_100%)]" />
    </div>
  );
}

function WallLamp({ className }: { className?: string }) {
  return (
    <div className={`absolute hidden md:block ${className ?? ''}`}>
      <div className="absolute left-1/2 top-1/2 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(242,184,102,0.34),rgba(242,184,102,0)_100%)] blur-2xl" />
      <div className="relative mx-auto h-16 w-9 rounded-[10px] border border-gold-200/50 bg-linear-to-b from-gold-100 via-gold-400 to-gold-600 shadow-[0_0_36px_10px_rgba(242,184,102,0.32)]" />
      <div className="mx-auto mt-1 h-1.5 w-12 rounded-full bg-black/50" />
    </div>
  );
}

function CinemaScreen() {
  return (
    <div className="absolute left-1/2 top-[clamp(56px,7.5vh,92px)] h-[clamp(210px,43vh,420px)] w-[min(78vw,920px)] -translate-x-1/2">
      {/* 银幕外发光 */}
      <div className="absolute -inset-x-10 -inset-y-8 rounded-[48px] bg-[radial-gradient(closest-side,rgba(88,138,220,0.34),rgba(88,138,220,0)_100%)] blur-2xl" />

      <div className="relative h-full w-full rounded-[18px] border border-white/10 bg-night-900 p-[6px] shadow-[0_0_70px_-8px_rgba(96,150,235,0.45),0_30px_80px_-20px_rgba(0,0,0,0.85),inset_0_0_0_1px_rgba(255,255,255,0.05)]">
        <div className="relative h-full w-full overflow-hidden rounded-[13px]">
          <svg
            className="absolute inset-0 h-full w-full"
            viewBox="0 0 900 360"
            preserveAspectRatio="xMidYMid slice"
            role="presentation"
          >
            <defs>
              <linearGradient id="scene-sky" x1="0" y1="0" x2="0.25" y2="1">
                <stop offset="0" stopColor="#3a5a8c" />
                <stop offset="0.45" stopColor="#22395f" />
                <stop offset="1" stopColor="#0c1830" />
              </linearGradient>
              <radialGradient id="scene-haze" cx="0.5" cy="0.5" r="0.5">
                <stop offset="0" stopColor="#b7cdf2" stopOpacity="0.55" />
                <stop offset="1" stopColor="#b7cdf2" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="scene-mist" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#8fb0e0" stopOpacity="0" />
                <stop offset="1" stopColor="#8fb0e0" stopOpacity="0.26" />
              </linearGradient>
            </defs>

            <rect width="900" height="360" fill="url(#scene-sky)" />
            <ellipse cx="610" cy="105" rx="280" ry="120" fill="url(#scene-haze)" />
            <ellipse cx="260" cy="190" rx="300" ry="95" fill="url(#scene-haze)" opacity="0.55" />
            <ellipse cx="760" cy="230" rx="240" ry="80" fill="url(#scene-haze)" opacity="0.4" />

            {/* 远山 */}
            <path
              d="M0 268 C 90 240 170 250 250 262 C 340 276 420 236 520 246 C 610 255 690 238 780 252 C 830 260 870 256 900 250 V360 H0 Z"
              fill="#12233f"
              opacity="0.9"
            />
            {/* 城市天际线 */}
            <path
              d="M0 300 H46 V272 H84 V288 H120 V256 H158 V284 H196 V266 H240 V292 H286 V274 H330 V296 H382 V268 H430 V290 H470 V262 H512 V286 H560 V270 H612 V294 H664 V276 H706 V298 H760 V264 H806 V286 H850 V272 H900 V360 H0 Z"
              fill="#0a1628"
            />
            {/* 近景山脊 */}
            <path
              d="M0 322 C 130 306 240 318 360 328 C 480 338 590 312 700 318 C 780 322 846 316 900 310 V360 H0 Z"
              fill="#060e1c"
            />
            <rect x="0" y="270" width="900" height="90" fill="url(#scene-mist)" opacity="0.5" />
          </svg>

          {/* 幕面暗角与上下压暗 */}
          <div className="absolute inset-0 bg-[radial-gradient(85%_78%_at_50%_42%,transparent_30%,rgba(3,7,16,0.78)_100%)]" />
          <div className="absolute inset-x-0 top-0 h-14 bg-linear-to-b from-black/45 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-black/55 to-transparent" />
        </div>
      </div>
    </div>
  );
}

function CinemaSeats() {
  return (
    <CinemaSeatsSvg className="absolute inset-x-0 bottom-0 h-[50vh] max-h-[480px] min-h-[260px] w-full" />
  );
}

/** 单独的观众席条带，用于观影房间页底部氛围 */
export function CinemaSeatsStrip({ className }: { className?: string }) {
  return <CinemaSeatsSvg className={className} />;
}

function CinemaSeatsSvg({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox={`0 0 ${SEAT_VIEW_WIDTH} ${SEAT_VIEW_HEIGHT}`}
      preserveAspectRatio="xMidYMax slice"
      role="presentation"
    >
      <defs>
        <linearGradient id="seat-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b0e18" />
          <stop offset="1" stopColor="#140509" />
        </linearGradient>
        <linearGradient id="seat-mid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5c1624" />
          <stop offset="0.4" stopColor="#3c0e18" />
          <stop offset="1" stopColor="#170509" />
        </linearGradient>
        <linearGradient id="seat-near" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#82263a" />
          <stop offset="0.3" stopColor="#581624" />
          <stop offset="0.72" stopColor="#2d0a12" />
          <stop offset="1" stopColor="#150408" />
        </linearGradient>
        <linearGradient id="seat-arm" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#240810" />
          <stop offset="1" stopColor="#0d0307" />
        </linearGradient>
      </defs>

      {SEAT_ROWS.map((row, rowIndex) => {
        const total = row.count * row.width + (row.count - 1) * row.gap;
        const startX = (SEAT_VIEW_WIDTH - total) / 2;

        return (
          <g key={rowIndex}>
            {Array.from({ length: row.count }, (_, index) => {
              const x = startX + index * (row.width + row.gap);
              const r = row.radius;
              const rimRadius = r - 3;

              return (
                <g key={index}>
                  <rect
                    x={x}
                    y={row.top}
                    width={row.width}
                    height={SEAT_VIEW_HEIGHT - row.top + 60}
                    rx={r}
                    fill={row.fill}
                  />
                  <path
                    d={`M ${x + 3} ${row.top + r} A ${rimRadius} ${rimRadius} 0 0 1 ${x + r} ${row.top + 3} H ${x + row.width - r} A ${rimRadius} ${rimRadius} 0 0 1 ${x + row.width - 3} ${row.top + r}`}
                    fill="none"
                    stroke={`rgba(255, 186, 150, ${row.rimOpacity})`}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  {rowIndex > 0 && (
                    <rect
                      x={x + row.width + row.gap / 2 - 8}
                      y={row.top + r + 36}
                      width={16}
                      height={SEAT_VIEW_HEIGHT}
                      rx={8}
                      fill="url(#seat-arm)"
                    />
                  )}
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

function PopcornBucket() {
  return (
    <svg
      className="absolute bottom-0 left-[1.2vw] hidden w-[clamp(150px,14vw,205px)] opacity-95 brightness-[0.86] saturate-[0.9] drop-shadow-[0_18px_30px_rgba(0,0,0,0.65)] lg:block"
      viewBox="0 0 200 230"
      role="presentation"
    >
      <defs>
        <radialGradient id="pop-grad" cx="0.38" cy="0.32" r="0.75">
          <stop offset="0" stopColor="#fff6dd" />
          <stop offset="0.55" stopColor="#ecd5a4" />
          <stop offset="1" stopColor="#b98f52" />
        </radialGradient>
        <linearGradient id="bucket-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000000" stopOpacity="0" />
          <stop offset="0.55" stopColor="#000000" stopOpacity="0.18" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.62" />
        </linearGradient>
        <clipPath id="bucket-clip">
          <path d="M50 104 H150 L137 222 Q136 230 128 230 H72 Q64 230 63 222 Z" />
        </clipPath>
      </defs>

      {/* 爆米花 */}
      <ellipse cx="104" cy="104" rx="58" ry="16" fill="#6b4b22" opacity="0.5" />
      {POPCORN_KERNELS.map((kernel, index) => (
        <circle
          key={index}
          cx={kernel.cx}
          cy={kernel.cy}
          r={kernel.r}
          fill="url(#pop-grad)"
        />
      ))}

      {/* 爆米花桶 */}
      <path d="M50 104 H150 L137 222 Q136 230 128 230 H72 Q64 230 63 222 Z" fill="#f1e4cc" />
      <g clipPath="url(#bucket-clip)">
        {Array.from({ length: 6 }, (_, index) => (
          <rect
            key={index}
            x={40 + index * 20}
            y={100}
            width={20}
            height={132}
            fill={index % 2 === 0 ? '#b8372f' : '#f1e4cc'}
          />
        ))}
        <rect x="40" y="100" width="120" height="132" fill="url(#bucket-shade)" />
      </g>
      <rect x="46" y="98" width="108" height="13" rx="6.5" fill="#e9dcc2" />
      <rect x="48" y="112" width="104" height="4" fill="#000000" opacity="0.22" />
    </svg>
  );
}

function DrinkCup() {
  return (
    <svg
      className="absolute bottom-0 right-[1.5vw] hidden w-[clamp(120px,11vw,165px)] opacity-90 brightness-[0.9] drop-shadow-[0_18px_30px_rgba(0,0,0,0.65)] lg:block"
      viewBox="0 0 180 230"
      role="presentation"
    >
      <defs>
        <linearGradient id="cup-lid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a6189" />
          <stop offset="1" stopColor="#22334f" />
        </linearGradient>
        <linearGradient id="cup-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#223a5e" />
          <stop offset="1" stopColor="#0e1c33" />
        </linearGradient>
        <linearGradient id="cup-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000000" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.5" />
        </linearGradient>
      </defs>

      {/* 吸管 */}
      <path d="M120 18 L104 92" stroke="#e8c37f" strokeWidth="7" strokeLinecap="round" />

      {/* 杯身 */}
      <path d="M52 102 H140 L131 222 Q130 230 122 230 H70 Q62 230 61 222 Z" fill="url(#cup-body)" />
      <path d="M52 102 H140 L131 222 Q130 230 122 230 H70 Q62 230 61 222 Z" fill="url(#cup-shade)" />

      {/* 品牌胶片盘 */}
      <g opacity="0.9">
        <circle cx="96" cy="160" r="25" fill="none" stroke="#e3a04a" strokeWidth="2.5" />
        <circle cx="96" cy="160" r="4" fill="#e3a04a" />
        <circle cx="96" cy="149" r="2.8" fill="#e3a04a" />
        <circle cx="96" cy="171" r="2.8" fill="#e3a04a" />
        <circle cx="105.5" cy="154.5" r="2.8" fill="#e3a04a" />
        <circle cx="86.5" cy="154.5" r="2.8" fill="#e3a04a" />
        <circle cx="86.5" cy="165.5" r="2.8" fill="#e3a04a" />
        <circle cx="105.5" cy="165.5" r="2.8" fill="#e3a04a" />
      </g>

      {/* 杯盖 */}
      <rect x="48" y="114" width="96" height="4" rx="2" fill="#000000" opacity="0.3" />
      <ellipse cx="96" cy="92" rx="48" ry="13" fill="#3d5277" />
      <rect x="44" y="88" width="104" height="16" rx="8" fill="url(#cup-lid)" />
    </svg>
  );
}
