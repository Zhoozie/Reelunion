interface RailTooltipProps {
  label: string;
  side: 'left' | 'right';
}

/** 收起轨道图标的悬停提示：左侧轨道向右展开，右侧轨道向左展开 */
export function RailTooltip({ label, side }: RailTooltipProps) {
  return (
    <span
      role="tooltip"
      aria-hidden="true"
      className={`pointer-events-none absolute top-1/2 z-40 -translate-y-1/2 whitespace-nowrap rounded-lg border border-white/10 bg-[#0d1729]/95 px-2.5 py-1.5 text-[10.5px] font-medium text-cream-100 opacity-0 shadow-[0_12px_30px_-10px_rgba(0,0,0,0.9)] backdrop-blur-md transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 ${
        side === 'right' ? 'left-full ml-2' : 'right-full mr-2'
      }`}
    >
      {label}
    </span>
  );
}
