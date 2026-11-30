import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart2, CreditCard, PieChart as PieIcon, TrendingUp } from 'lucide-react';
import { CurrencyCode, OverviewRange, Transaction } from '../../types/finance';
import { useDiscreetMode } from '../../utils/discreetContext';
import {
  calculateCategoryBreakdown,
  formatCurrency,
  formatShortMonthLabel,
  getMonthKey,
  getPreviousMonthKey,
  isCurrencyMasked,
} from '../../utils/finance';

interface AnalyticsViewProps {
  transactions: Transaction[];
  selectedMonth: string;
  currency: CurrencyCode;
  onAddTransaction: () => void;
}

type AnalyticsPeriod = OverviewRange | 'all_time';

export const AnalyticsView: React.FC<AnalyticsViewProps> = React.memo(({
  transactions,
  selectedMonth,
  currency,
  onAddTransaction,
}) => {
  const discreetMode = useDiscreetMode();
  const [period, setPeriod] = useState<AnalyticsPeriod>('this_month');

  // Monthly Income vs Expense data across available recent months
  const monthlyComparisonData = useMemo(() => {
    const monthSet = new Set<string>();
    for (let i = 5; i >= 0; i--) {
      monthSet.add(getPreviousMonthKey(selectedMonth, i));
    }
    for (const tx of transactions) {
      if (tx.date) monthSet.add(getMonthKey(tx.date));
    }
    const sortedMonths = Array.from(monthSet).sort().slice(-6);

    return sortedMonths.map((mk) => {
      const mTxs = transactions.filter((t) => getMonthKey(t.date) === mk);
      const income = mTxs
        .filter((t) => t.type === 'income')
        .reduce((s, t) => s + t.amount, 0);
      const expenses = mTxs
        .filter((t) => t.type === 'expense')
        .reduce((s, t) => s + t.amount, 0);
      return {
        month: formatShortMonthLabel(mk),
        income,
        expenses,
      };
    });
  }, [transactions, selectedMonth]);

  // Daily spending trend for the selected period
  const filteredExpenses = useMemo(() => {
    if (period === 'all_time') {
      return transactions.filter((t) => t.type === 'expense');
    }
    const months =
      period === 'this_month'
        ? [selectedMonth]
        : period === 'last_month'
        ? [getPreviousMonthKey(selectedMonth, 1)]
        : [
            selectedMonth,
            getPreviousMonthKey(selectedMonth, 1),
            getPreviousMonthKey(selectedMonth, 2),
          ];
    return transactions.filter(
      (t) => t.type === 'expense' && months.includes(getMonthKey(t.date))
    );
  }, [transactions, selectedMonth, period]);

  const spendingTrendData = useMemo(() => {
    const byDate = new Map<string, number>();
    for (const tx of filteredExpenses) {
      byDate.set(tx.date, (byDate.get(tx.date) || 0) + tx.amount);
    }
    return Array.from(byDate.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, amount]) => ({
        date: date.slice(5), // MM-DD
        amount,
      }));
  }, [filteredExpenses]);

  const categoryBreakdown = useMemo(() => {
    if (period === 'all_time') {
      const total = filteredExpenses.reduce((s, t) => s + t.amount, 0);
      if (total === 0) return { totalSpent: 0, items: [] };
      const map = new Map<string, number>();
      for (const tx of filteredExpenses) {
        map.set(tx.category, (map.get(tx.category) || 0) + tx.amount);
      }
      const colors = ['#16A34A', '#2563EB', '#F59E0B', '#7C3AED', '#E11D48', '#0D9488', '#6B7280'];
      const items = Array.from(map.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([cat, amt], idx) => ({
          category: cat,
          label: cat,
          amount: amt,
          percentage: Math.round((amt / total) * 100),
          color: colors[idx % colors.length],
        }));
      return { totalSpent: total, items };
    }
    const res = calculateCategoryBreakdown(transactions, selectedMonth, period, 10);
    return { totalSpent: res.totalSpent, items: res.allItems };
  }, [transactions, selectedMonth, period, filteredExpenses]);

  const paymentMethodData = useMemo(() => {
    const total = filteredExpenses.reduce((s, t) => s + t.amount, 0);
    if (total === 0) return [];
    const map = new Map<string, number>();
    for (const tx of filteredExpenses) {
      map.set(tx.paymentMethod, (map.get(tx.paymentMethod) || 0) + tx.amount);
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([method, amount]) => ({
        method,
        amount,
        percentage: Math.round((amount / total) * 100),
      }));
  }, [filteredExpenses]);

  if (transactions.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl sm:text-[26px] font-bold text-[#181C19] dark:text-[#EDF2EE]">
            Analytics
          </h1>
          <p className="text-sm text-[#647067] dark:text-[#96A399] mt-0.5">
            Visual breakdowns of your cash flow and category trends.
          </p>
        </div>

        <div className="bg-white dark:bg-[#141A16] rounded-2xl border border-[#EAECE8] dark:border-[#232B25] py-16 px-6 text-center flex flex-col items-center">
          <div className="w-12 h-12 rounded-2xl bg-[#E8F1E9] dark:bg-[#1B3324] flex items-center justify-center mb-3">
            <BarChart2 className="w-6 h-6 text-[#144E2D] dark:text-[#6EE7B7]" />
          </div>
          <h2 className="font-display text-lg font-bold text-[#181C19] dark:text-[#EDF2EE]">
            No data to analyze yet
          </h2>
          <p className="text-sm text-[#6B756D] dark:text-[#8E9B92] mt-1 mb-4 max-w-md">
            Add income and expense transactions to generate category distributions, monthly comparisons, and spending trends.
          </p>
          <button
            type="button"
            onClick={onAddTransaction}
            className="px-5 py-2.5 rounded-xl bg-[#144E2D] hover:bg-[#0E3A21] text-white text-sm font-semibold cursor-pointer"
          >
            Add First Transaction
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header + Period Controls */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3.5 sm:gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-[22px] sm:text-[26px] font-bold tracking-tight text-[#181C19] dark:text-[#EDF2EE] leading-tight">
            Analytics
          </h1>
          <p className="text-[13px] sm:text-sm text-[#647067] dark:text-[#96A399] mt-1 leading-snug">
            <span className="sm:hidden">Cash flow, trends, and category insights.</span>
            <span className="hidden sm:inline">
              Income vs expenses, spending trends, and payment methods.
            </span>
          </p>
        </div>

        <div className="grid grid-cols-4 sm:inline-flex p-1 rounded-full bg-[#ECEFE9] dark:bg-[#19211C] w-full sm:w-auto shrink-0">
          {(
            [
              { id: 'this_month', label: 'This Month', short: 'This Mo' },
              { id: 'last_month', label: 'Last Month', short: 'Last Mo' },
              { id: 'last_3_months', label: 'Last 3 Months', short: '3 Months' },
              { id: 'all_time', label: 'All Time', short: 'All Time' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPeriod(opt.id)}
              className={`px-2 sm:px-3.5 py-2 sm:py-1.5 rounded-full text-[11.5px] sm:text-xs font-semibold transition-all cursor-pointer whitespace-nowrap text-center truncate ${
                period === opt.id
                  ? 'bg-white dark:bg-[#1E6B3F] text-[#144E2D] dark:text-white shadow-2xs'
                  : 'text-[#556058] dark:text-[#96A399] hover:text-[#181C19] dark:hover:text-white'
              }`}
            >
              <span className="sm:hidden">{opt.short}</span>
              <span className="hidden sm:inline">{opt.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Row 1: Monthly Income vs Expenses + Spending Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-5">
        {/* Monthly Income vs Expenses */}
        <section className="pb-5 border-b border-[#EAECE8] dark:border-[#222924] sm:bg-white sm:dark:bg-[#141A16] sm:rounded-2xl sm:border sm:border-[#EAECE8] sm:dark:border-[#232B25] sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3 sm:mb-4">
            <div className="flex items-center gap-2">
              <BarChart2 className="w-[18px] h-[18px] sm:w-5 sm:h-5 text-[#144E2D] dark:text-[#6EE7B7]" />
              <h2 className="font-display text-[15.5px] sm:text-base font-bold text-[#181C19] dark:text-[#EDF2EE]">
                <span className="sm:hidden">Income &amp; Expenses</span>
                <span className="hidden sm:inline">Monthly Income vs Expenses</span>
              </h2>
            </div>
            <div className="flex items-center gap-3 text-xs text-[#647067] dark:text-[#96A399]">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#22C55E]" /> Income
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#DC2626]" /> Expenses
              </span>
            </div>
          </div>

          <div className="h-[195px] sm:h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyComparisonData} margin={{ top: 8, right: 6, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94A398" strokeOpacity={0.25} />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 11, fill: '#6B756D' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#6B756D' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) =>
                    discreetMode || isCurrencyMasked()
                      ? '••'
                      : v >= 1000
                      ? `${Math.round(v / 1000)}k`
                      : String(v)
                  }
                />
                <Tooltip
                  formatter={(val) => formatCurrency(Number(val), currency)}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E5E8E3',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="income" name="Income" fill="#22C55E" radius={[5, 5, 0, 0]} maxBarSize={26} />
                <Bar dataKey="expenses" name="Expenses" fill="#DC2626" radius={[5, 5, 0, 0]} maxBarSize={26} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Daily Spending Trend */}
        <section className="pb-5 border-b border-[#EAECE8] dark:border-[#222924] sm:bg-white sm:dark:bg-[#141A16] sm:rounded-2xl sm:border sm:border-[#EAECE8] sm:dark:border-[#232B25] sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-3 sm:mb-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-[18px] h-[18px] sm:w-5 sm:h-5 text-[#144E2D] dark:text-[#6EE7B7]" />
              <h2 className="font-display text-[15.5px] sm:text-base font-bold text-[#181C19] dark:text-[#EDF2EE]">
                Spending Trend
              </h2>
            </div>
            {spendingTrendData.length > 0 && (
              <span className="text-xs font-semibold text-[#181C19] dark:text-[#EDF2EE] tabular-nums">
                {formatCurrency(categoryBreakdown.totalSpent, currency)}
              </span>
            )}
          </div>

          {spendingTrendData.length === 0 ? (
            <div className="h-[175px] sm:h-[260px] flex items-center justify-center text-sm text-[#6B756D] dark:text-[#8E9B92]">
              No expense entries in the selected timeframe.
            </div>
          ) : (
            <div className="h-[185px] sm:h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={spendingTrendData} margin={{ top: 8, right: 6, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="spendTrendGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#16A34A" stopOpacity={0.24} />
                      <stop offset="100%" stopColor="#16A34A" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94A398" strokeOpacity={0.25} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: '#6B756D' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#6B756D' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) =>
                      discreetMode || isCurrencyMasked()
                        ? '••'
                        : v >= 1000
                        ? `${Math.round(v / 1000)}k`
                        : String(v)
                    }
                  />
                  <Tooltip
                    formatter={(val) => formatCurrency(Number(val), currency)}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E5E8E3',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    name="Spent"
                    stroke="#16A34A"
                    strokeWidth={2.2}
                    fill="url(#spendTrendGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {/* Row 2: Category Distribution + Payment Method Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-5">
        <section className="lg:col-span-7 pb-5 border-b border-[#EAECE8] dark:border-[#222924] sm:bg-white sm:dark:bg-[#141A16] sm:rounded-2xl sm:border sm:border-[#EAECE8] sm:dark:border-[#232B25] sm:p-6">
          <div className="flex items-center gap-2 mb-3 sm:mb-4">
            <PieIcon className="w-[18px] h-[18px] sm:w-5 sm:h-5 text-[#144E2D] dark:text-[#6EE7B7]" />
            <h2 className="font-display text-[15.5px] sm:text-base font-bold text-[#181C19] dark:text-[#EDF2EE]">
              <span className="sm:hidden">Category Breakdown</span>
              <span className="hidden sm:inline">Expense Distribution by Category</span>
            </h2>
          </div>

          {categoryBreakdown.items.length === 0 ? (
            <div className="py-10 sm:py-12 text-center text-sm text-[#6B756D] dark:text-[#8E9B92]">
              No category expenses recorded for this period.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-4 sm:gap-6">
              <div className="sm:col-span-5 relative h-[176px] sm:h-[210px] flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown.items}
                      dataKey="amount"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={76}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {categoryBreakdown.items.map((entry) => (
                        <Cell key={entry.category} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val) => formatCurrency(Number(val), currency)}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E5E8E3',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="font-display text-base sm:text-lg font-bold text-[#181C19] dark:text-[#EDF2EE] tabular-nums">
                    {formatCurrency(categoryBreakdown.totalSpent, currency)}
                  </span>
                  <span className="text-[11px] text-[#6B756D] dark:text-[#8E9B92]">Total</span>
                </div>
              </div>

              <div className="sm:col-span-7 space-y-2.5 sm:space-y-3">
                {categoryBreakdown.items.map((item) => (
                  <div key={item.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 font-medium text-[#181C19] dark:text-[#EDF2EE] min-w-0 truncate">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="truncate">{item.category}</span>
                      </span>
                      <span className="tabular-nums text-[#4D574F] dark:text-[#A3B0A7] shrink-0 ml-2">
                        <strong className="text-[#181C19] dark:text-[#EDF2EE]">
                          {formatCurrency(item.amount, currency)}
                        </strong>{' '}
                        ({item.percentage}%)
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#ECEEEB] dark:bg-[#1E2621] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.max(4, item.percentage)}%`,
                          backgroundColor: item.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="lg:col-span-5 pb-2 sm:bg-white sm:dark:bg-[#141A16] sm:rounded-2xl sm:border sm:border-[#EAECE8] sm:dark:border-[#232B25] sm:p-6">
          <div className="flex items-center gap-2 mb-3 sm:mb-4">
            <CreditCard className="w-[18px] h-[18px] sm:w-5 sm:h-5 text-[#144E2D] dark:text-[#6EE7B7]" />
            <h2 className="font-display text-[15.5px] sm:text-base font-bold text-[#181C19] dark:text-[#EDF2EE]">
              Payment Methods
            </h2>
          </div>

          {paymentMethodData.length === 0 ? (
            <div className="py-10 sm:py-12 text-center text-sm text-[#6B756D] dark:text-[#8E9B92]">
              No payment method data for this period.
            </div>
          ) : (
            <div className="space-y-3">
              {paymentMethodData.map((pm) => (
                <div key={pm.method} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[13px] sm:text-sm">
                    <span className="font-medium text-[#181C19] dark:text-[#EDF2EE]">
                      {pm.method}
                    </span>
                    <span className="tabular-nums text-xs text-[#647067] dark:text-[#96A399]">
                      <strong className="text-[13px] sm:text-sm text-[#181C19] dark:text-[#EDF2EE]">
                        {formatCurrency(pm.amount, currency)}
                      </strong>{' '}
                      · {pm.percentage}%
                    </span>
                  </div>
                  <div className="h-1.5 sm:h-2 rounded-full bg-[#ECEEEB] dark:bg-[#1E2621] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#16A34A] dark:bg-[#34D399]"
                      style={{ width: `${Math.max(5, pm.percentage)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
});

AnalyticsView.displayName = 'AnalyticsView';
