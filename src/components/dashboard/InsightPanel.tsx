import React from 'react';
import { ArrowRight, ChevronRight, Lightbulb, TrendingDown, TrendingUp } from 'lucide-react';
import { FinancialInsight } from '../../utils/finance';

interface InsightPanelProps {
  insight: FinancialInsight;
  onViewDetails: () => void;
}

export const InsightPanel: React.FC<InsightPanelProps> = React.memo(({ insight, onViewDetails }) => {
  return (
    <>
      {/* Mobile Compact Single-Row Insight Banner */}
      <button
        type="button"
        onClick={onViewDetails}
        aria-label="Financial Insight — View Details"
        className="sm:hidden w-full text-left rounded-2xl bg-gradient-to-r from-[#144E2D] to-[#0C351E] text-white px-3.5 py-3 flex items-center justify-between gap-3 shadow-xs active:opacity-95 transition-opacity cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-full bg-white/12 flex items-center justify-center shrink-0">
            <Lightbulb
              className={`w-4 h-4 ${
                insight.isPositive ? 'text-[#FCD34D]' : 'text-[#FCA5A5]'
              }`}
            />
          </div>
          <p className="text-[13px] font-medium text-white leading-snug line-clamp-2">
            {insight.isPositive && insight.headline.toLowerCase().includes('track')
              ? `Great! ${insight.description}`
              : `${insight.headline} — ${insight.description}`}
          </p>
        </div>
        <ChevronRight className="w-4 h-4 text-white/80 shrink-0" />
      </button>

      {/* Desktop Financial Insight Card */}
      <section
        aria-label="Financial Insight"
        className="hidden sm:flex relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#144E2D] via-[#114226] to-[#0B301B] text-white p-6 flex-col justify-between h-full min-h-[252px]"
      >
        {/* Subtle atmospheric circles matching reference */}
        <div
          className="absolute -right-8 -top-8 w-40 h-40 rounded-full bg-white/[0.04] pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute right-12 top-16 w-24 h-24 rounded-full bg-[#34D399]/[0.06] pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-[68%]">
          <div className="mb-3">
            {insight.isPositive ? (
              <TrendingUp className="w-7 h-7 text-[#4ADE80]" />
            ) : (
              <TrendingDown className="w-7 h-7 text-[#FBBF24]" />
            )}
          </div>

          <h2 className="font-display text-[22px] font-bold tracking-tight leading-snug text-white">
            {insight.headline}
          </h2>
          <p className="text-[13.5px] leading-relaxed text-[#D2E4D8] mt-1.5">
            {insight.description}
          </p>
        </div>

        <div className="relative z-10 mt-6">
          <button
            type="button"
            onClick={onViewDetails}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-[#F1F6F2] text-[#144E2D] text-[13px] font-semibold transition-colors duration-150 cursor-pointer shadow-xs whitespace-nowrap"
          >
            <span>View Details</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Stacked Gold Coins + Sprouting Plant Illustration */}
        <svg
          width="136"
          height="156"
          viewBox="0 0 136 156"
          fill="none"
          aria-hidden="true"
          className="w-[136px] h-[156px] absolute right-3 bottom-0 pointer-events-none select-none"
        >
          {/* Soft glow behind sprout */}
          <circle cx="88" cy="52" r="34" fill="#4ADE80" fillOpacity="0.08" />

          {/* Plant stem & leaves growing from tall coin stack */}
          <path
            d="M84 62C84 48 84 39 84 32"
            stroke="#4ADE80"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M84 36C74 28 60 28 54 35C63 42 74 43 84 36Z"
            fill="#6EE7B7"
          />
          <path
            d="M84 32C94 21 110 20 118 28C109 37 96 39 84 32Z"
            fill="#34D399"
          />

          {/* Back/tall coin stack */}
          {[0, 1, 2, 3, 4, 5, 6].map((i) => {
            const y = 132 - i * 11;
            return (
              <g key={`tall-${i}`}>
                <ellipse cx="86" cy={y + 4} rx="27" ry="8" fill="#D99B26" />
                <rect x="59" y={y} width="54" height="5" fill="#E5AC38" />
                <ellipse cx="86" cy={y} rx="27" ry="8" fill="#FCD34D" />
                <ellipse
                  cx="86"
                  cy={y}
                  rx="22"
                  ry="5.5"
                  stroke="#E5AC38"
                  strokeWidth="1"
                />
              </g>
            );
          })}

          {/* Front/short coin stack */}
          {[0, 1, 2].map((i) => {
            const y = 136 - i * 11;
            return (
              <g key={`short-${i}`}>
                <ellipse cx="44" cy={y + 4} rx="23" ry="7" fill="#C98A1B" />
                <rect x="21" y={y} width="46" height="5" fill="#DF9F2C" />
                <ellipse cx="44" cy={y} rx="23" ry="7" fill="#FBBF24" />
                <ellipse
                  cx="44"
                  cy={y}
                  rx="18"
                  ry="4.5"
                  stroke="#D99B26"
                  strokeWidth="1"
                />
              </g>
            );
          })}
        </svg>
      </section>
    </>
  );
});

InsightPanel.displayName = 'InsightPanel';
