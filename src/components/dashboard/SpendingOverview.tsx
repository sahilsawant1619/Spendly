import React from 'react';
import { BarChart2 } from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { CurrencyCode, OverviewRange } from '../../types/finance';
import { useDiscreetMode } from '../../utils/discreetContext';
import { CategoryBreakdownItem, formatCurrency } from '../../utils/finance';

interface SpendingOverviewProps {
  totalSpent: number;
  items: CategoryBreakdownItem[];
  range: OverviewRange;
  onRangeChange: (range: OverviewRange) => void;
  currency: CurrencyCode;
  onAddExpense: () => void;
}

const RANGE_OPTIONS: { id: OverviewRange; label: string }[] = [
  { id: 'this_month', label: 'This Month' },
  { id: 'last_month', label: 'Last Month' },
  { id: 'last_3_months', label: 'Last 3 Months' },
];

export const SpendingOverview: React.FC<SpendingOverviewProps> = React.memo(({
  totalSpent,
  items,
  range,
  onRangeChange,
  currency,
  onAddExpense,
}) => {
  useDiscreetMode();
  return (
    <section
      aria-label="Spending Overview"
      className="bg-white dark:bg-[#141A16] rounded-2xl border border-[#EAECE8] dark:border-[#232B25] p-4 sm:p-6 flex flex-col justify-between"
    >
      {/* Card Header */}
      <div className="flex items-center justify-between gap-2 sm:gap-3 mb-3.5 sm:mb-5">
        <div className="flex items-center gap-2 min-w-0">
          <BarChart2 className="w-[18px] h-[18px] sm:w-5 sm:h-5 text-[#144E2D] dark:text-[#6EE7B7] shrink-0" />
          <h2 className="font-display text-[15.5px] sm:text-[17px] font-bold text-[#181C19] dark:text-[#EDF2EE] truncate">
            Spending Overview
          </h2>
        </div>

        {/* Mobile Compact Range Dropdown */}
        <select
          aria-label="Spending overview timeframe"
          value={range}
          onChange={(e) => onRangeChange(e.target.value as OverviewRange)}
          className="sm:hidden h-8 px-2.5 rounded-full bg-[#F4F6F3] dark:bg-[#1B231E] border border-[#E6EAE4] dark:border-[#27312A] text-xs font-medium text-[#181C19] dark:text-[#EDF2EE] focus:outline-none focus:border-[#144E2D] shrink-0"
        >
          {RANGE_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>

        {/* Desktop Segmented Range Filter */}
        <div
          role="tablist"
          aria-label="Spending overview timeframe"
          className="hidden sm:inline-flex items-center p-1 rounded-full bg-[#F5F7F4] dark:bg-[#1B231E] border border-[#E6EAE4] dark:border-[#27312A]"
        >
          {RANGE_OPTIONS.map((opt) => {
            const active = range === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onRangeChange(opt.id)}
                className={`px-3 py-1 rounded-full text-[12px] font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap text-center ${
                  active
                    ? 'bg-[#144E2D] text-white shadow-xs'
                    : 'text-[#4D574F] dark:text-[#A3B0A7] hover:text-[#181C19] dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Content */}
      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 sm:py-10 text-center">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#F1F5F1] dark:bg-[#1D2620] flex items-center justify-center mb-3">
            <BarChart2 className="w-5 h-5 text-[#647067] dark:text-[#8E9B92]" />
          </div>
          <p className="text-sm font-semibold text-[#181C19] dark:text-[#EDF2EE]">
            No expenses recorded for this period
          </p>
          <p className="text-xs text-[#6B756D] dark:text-[#8E9B92] mt-1 mb-4">
            Log an expense to see your category spending breakdown.
          </p>
          <button
            type="button"
            onClick={onAddExpense}
            className="px-4 py-2.5 sm:py-2 rounded-xl bg-[#144E2D] hover:bg-[#0E3A21] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Add Expense
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-12 items-center gap-3 sm:gap-5 md:gap-6">
          {/* Donut Chart */}
          <div className="col-span-5 relative h-[142px] sm:h-[200px] flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={items}
                  dataKey="amount"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  innerRadius="64%"
                  outerRadius="92%"
                  paddingAngle={2}
                  startAngle={90}
                  endAngle={-270}
                  stroke="none"
                >
                  {items.map((entry) => (
                    <Cell key={entry.category} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => formatCurrency(Number(value), currency)}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E5E8E3',
                    fontSize: '12px',
                    padding: '6px 10px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            {/* Center Total Label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-2">
              <span className="font-display text-[14px] sm:text-[20px] font-bold text-[#181C19] dark:text-[#EDF2EE] tabular-nums leading-tight text-center">
                {formatCurrency(totalSpent, currency)}
              </span>
              <span className="text-[10px] sm:text-[11.5px] text-[#6B756D] dark:text-[#96A399] mt-0.5">
                Total Spent
              </span>
            </div>
          </div>

          {/* Category Breakdown List */}
          <div className="col-span-7 space-y-2 sm:space-y-3">
            {items.map((item) => (
              <div
                key={item.category}
                className="grid grid-cols-12 items-center gap-1.5 sm:gap-2 text-[12.5px] sm:text-[13.5px]"
              >
                <div className="col-span-8 sm:col-span-6 flex items-center gap-2 sm:gap-2.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                    aria-hidden="true"
                  />
                  <span className="font-medium text-[#2A302B] dark:text-[#DDE5DF] truncate">
                    {item.label}
                  </span>
                </div>
                <div className="col-span-4 sm:col-span-2 text-right font-semibold sm:font-normal text-[#181C19] sm:text-[#626C64] dark:text-[#EDF2EE] sm:dark:text-[#9AA89E] tabular-nums">
                  {item.percentage}%
                </div>
                <div className="hidden sm:block sm:col-span-4 text-right font-semibold text-[#181C19] dark:text-[#EDF2EE] tabular-nums">
                  {formatCurrency(item.amount, currency)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
});

SpendingOverview.displayName = 'SpendingOverview';
