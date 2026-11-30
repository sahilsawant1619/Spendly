import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  PiggyBank,
  Wallet,
} from 'lucide-react';
import { CurrencyCode } from '../../types/finance';
import { useDiscreetMode } from '../../utils/discreetContext';
import {
  formatCurrency,
  MonthMetrics,
} from '../../utils/finance';

interface SummaryCardsProps {
  metrics: MonthMetrics;
  currency: CurrencyCode;
}

function buildSparklinePath(values: number[], width = 88, height = 28): { line: string; area: string } {
  if (values.length === 0) {
    return { line: '', area: '' };
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const padY = 4;
  const usableH = height - padY * 2;

  const pts = values.map((v, idx) => {
    const x = (idx / Math.max(1, values.length - 1)) * width;
    const y = padY + usableH - ((v - min) / span) * usableH;
    return { x, y };
  });

  if (pts.length === 1) {
    return {
      line: `M 0 ${pts[0].y} L ${width} ${pts[0].y}`,
      area: `M 0 ${height} L 0 ${pts[0].y} L ${width} ${pts[0].y} L ${width} ${height} Z`,
    };
  }

  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const cx = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }

  const area = `${d} L ${width} ${height} L 0 ${height} Z`;
  return { line: d, area };
}

interface SparklineProps {
  values: number[];
  strokeColor: string;
  gradientId: string;
  width?: number;
  height?: number;
  showEndDot?: boolean;
}

const Sparkline: React.FC<SparklineProps> = ({
  values,
  strokeColor,
  gradientId,
  width = 88,
  height = 28,
  showEndDot = false,
}) => {
  const { line, area } = buildSparklinePath(values, width, height);
  const min = values.length ? Math.min(...values) : 0;
  const max = values.length ? Math.max(...values) : 0;
  const span = max - min || 1;
  const padY = 4;
  const usableH = height - padY * 2;
  const lastVal = values.length ? values[values.length - 1] : 0;
  const lastY = padY + usableH - ((lastVal - min) / span) * usableH;

  return (
    <svg
      width={width}
      height={height}
      viewBox={showEndDot ? `-4 0 ${width + 8} ${height}` : `0 0 ${width} ${height}`}
      fill="none"
      className="overflow-hidden shrink-0"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
          <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradientId})`} />
      <path
        d={line}
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {showEndDot && values.length > 0 && (
        <circle cx={width} cy={lastY} r="3" fill={strokeColor} />
      )}
    </svg>
  );
};

function formatDelta(
  pct: number | null,
  invertGood = false
): { text: string; colorClass: string; heroColorClass: string } {
  if (pct === null) {
    return {
      text: 'New period',
      colorClass: 'text-[#5A655D] dark:text-[#96A59B]',
      heroColorClass: 'text-white/80',
    };
  }
  if (pct === 0) {
    return {
      text: '0% vs last mo',
      colorClass: 'text-[#5A655D] dark:text-[#96A59B]',
      heroColorClass: 'text-white/80',
    };
  }
  const arrow = pct > 0 ? '↑' : '↓';
  const sign = pct > 0 ? '+' : '-';
  const abs = Math.abs(pct);
  const isGood = invertGood ? pct < 0 : pct > 0;
  return {
    text: `${arrow} ${sign}${abs}%`,
    colorClass: isGood
      ? 'text-[#15803D] dark:text-[#4ADE80]'
      : 'text-[#DC2626] dark:text-[#F87171]',
    heroColorClass: isGood ? 'text-[#6EE7B7]' : 'text-[#FCA5A5]',
  };
}

export const SummaryCards: React.FC<SummaryCardsProps> = React.memo(({
  metrics,
  currency,
}) => {
  useDiscreetMode();

  const balanceDelta = formatDelta(metrics.balanceDeltaPct, false);
  const expensesDelta = formatDelta(metrics.expensesDeltaPct, true);
  const incomeDelta = formatDelta(metrics.incomeDeltaPct, false);
  const savingsDelta = formatDelta(metrics.savingsDeltaPct, false);

  const cards = [
    {
      id: 'balance',
      label: 'Total Balance',
      amount: formatCurrency(metrics.totalBalance, currency),
      delta: balanceDelta,
      sparkline: metrics.balanceSparkline,
      strokeColor: '#16A34A',
      cardClass:
        'bg-[#EAF4EC] dark:bg-[#15261C] border-[#DCEAD0]/50 dark:border-[#213A2B]',
      iconBgClass: 'bg-[#D1E7D5] dark:bg-[#1F3D2B]',
      iconColorClass: 'text-[#144E2D] dark:text-[#6EE7B7]',
      Icon: Wallet,
    },
    {
      id: 'expenses',
      label: 'Total Expenses',
      amount: formatCurrency(metrics.totalExpenses, currency),
      delta: expensesDelta,
      sparkline: metrics.expensesSparkline,
      strokeColor: '#DC2626',
      cardClass:
        'bg-[#F9EAEB] dark:bg-[#29171A] border-[#F2DADB]/60 dark:border-[#3F2327]',
      iconBgClass: 'bg-[#F3D1D3] dark:bg-[#462025]',
      iconColorClass: 'text-[#DC2626] dark:text-[#F87171]',
      Icon: ArrowDown,
    },
    {
      id: 'income',
      label: 'Total Income',
      amount: formatCurrency(metrics.totalIncome, currency),
      delta: incomeDelta,
      sparkline: metrics.incomeSparkline,
      strokeColor: '#16A34A',
      cardClass:
        'bg-[#E8F5E9] dark:bg-[#14271B] border-[#D5ECD7]/60 dark:border-[#1E3B28]',
      iconBgClass: 'bg-[#CBE8CC] dark:bg-[#1D3E29]',
      iconColorClass: 'text-[#16A34A] dark:text-[#4ADE80]',
      Icon: ArrowUp,
    },
    {
      id: 'savings',
      label: 'Savings',
      amount: formatCurrency(metrics.savings, currency),
      delta: savingsDelta,
      sparkline: metrics.savingsSparkline,
      strokeColor: '#E59400',
      cardClass:
        'bg-[#FDF3E1] dark:bg-[#2A2213] border-[#F8E4BE]/60 dark:border-[#41341B]',
      iconBgClass: 'bg-[#F8DFB2] dark:bg-[#493818]',
      iconColorClass: 'text-[#D97706] dark:text-[#FBBF24]',
      Icon: PiggyBank,
    },
  ];

  const mobileSubCards = [
    {
      id: 'income',
      label: 'Income',
      amount: formatCurrency(metrics.totalIncome, currency),
      iconBgClass: 'bg-[#E5F4EA] dark:bg-[#183322]',
      iconColorClass: 'text-[#15803D] dark:text-[#4ADE80]',
      Icon: ArrowUp,
    },
    {
      id: 'expenses',
      label: 'Expenses',
      amount: formatCurrency(metrics.totalExpenses, currency),
      iconBgClass: 'bg-[#FCE8E8] dark:bg-[#3A1B1E]',
      iconColorClass: 'text-[#DC2626] dark:text-[#F87171]',
      Icon: ArrowDown,
    },
    {
      id: 'savings',
      label: 'Savings',
      amount: formatCurrency(metrics.savings, currency),
      iconBgClass: 'bg-[#FEF3DC] dark:bg-[#382B13]',
      iconColorClass: 'text-[#D97706] dark:text-[#FBBF24]',
      Icon: PiggyBank,
    },
  ];

  return (
    <section aria-label="Financial Summary">
      {/* Mobile Hero Balance Card + 3 Compact Sub-Cards */}
      <div className="sm:hidden space-y-2.5">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#165732] via-[#134B2B] to-[#0C351E] text-white p-4 shadow-sm">
          {/* Subtle atmospheric circle */}
          <div
            className="absolute -right-8 -bottom-10 w-36 h-36 rounded-full bg-[#4ADE80]/10 pointer-events-none"
            aria-hidden="true"
          />

          <div className="relative z-20 flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-white/90">
              Total Balance
            </span>
          </div>

          <div className="relative z-10 mt-2 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display text-[30px] font-bold tracking-tight text-white tabular-nums leading-none truncate">
                {formatCurrency(metrics.totalBalance, currency)}
              </p>
              <p className={`text-[12px] font-medium tabular-nums mt-2 ${balanceDelta.heroColorClass}`}>
                {metrics.balanceDeltaPct === null || metrics.balanceDeltaPct === 0
                  ? balanceDelta.text
                  : `${balanceDelta.text} vs last month`}
              </p>
            </div>

            <div className="shrink-0 pb-0.5 overflow-hidden">
              <Sparkline
                values={metrics.balanceSparkline}
                strokeColor="#4ADE80"
                gradientId="spark-mobile-hero-balance"
                width={108}
                height={42}
                showEndDot
              />
            </div>
          </div>
        </div>

        {/* 3 Compact Income / Expenses / Savings Cards */}
        <div className="grid grid-cols-3 gap-2">
          {mobileSubCards.map(({ id, label, amount, iconBgClass, iconColorClass, Icon }) => (
            <div
              key={id}
              className="bg-white dark:bg-[#141A16] rounded-2xl border border-[#EAECE8] dark:border-[#232B25] p-3"
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${iconBgClass}`}>
                <Icon className={`w-4 h-4 ${iconColorClass}`} />
              </div>
              <p className="text-[11.5px] font-medium text-[#5A655D] dark:text-[#9CA89F] mt-2 truncate">
                {label}
              </p>
              <p className="font-display text-[15px] font-bold text-[#181C19] dark:text-[#F2F6F3] tabular-nums leading-tight mt-0.5 truncate">
                {amount}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Desktop 4-Column Financial Summary Cards */}
      <div className="hidden sm:grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.Icon;
          return (
            <div
              key={card.id}
              className={`rounded-2xl p-5 border transition-colors ${card.cardClass}`}
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${card.iconBgClass}`}
                >
                  <Icon className={`w-5 h-5 ${card.iconColorClass}`} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-medium text-[#4A554D] dark:text-[#A9B7AE] truncate">
                    {card.label}
                  </p>
                  <p className="font-display text-[26px] font-bold tracking-tight text-[#181C19] dark:text-[#F2F6F3] tabular-nums leading-tight mt-0.5 truncate">
                    {card.amount}
                  </p>
                </div>
              </div>

              <div className="mt-3.5 flex items-end justify-between gap-2">
                <span className={`text-[12.5px] font-semibold tabular-nums truncate ${card.delta.colorClass}`}>
                  {card.delta.text}
                </span>
                <div className="w-[88px] overflow-hidden shrink-0">
                  <Sparkline
                    values={card.sparkline}
                    strokeColor={card.strokeColor}
                    gradientId={`spark-${card.id}`}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
});

SummaryCards.displayName = 'SummaryCards';
