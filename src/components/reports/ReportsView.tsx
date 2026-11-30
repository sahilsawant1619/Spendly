import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { CurrencyCode, Transaction } from '../../types/finance';
import { useDiscreetMode } from '../../utils/discreetContext';
import {
  calculateCategoryBreakdown,
  calculateMonthMetrics,
  formatCurrency,
  formatMonthLabel,
  formatShortDate,
  formatSignedCurrency,
  getMonthKey,
} from '../../utils/finance';

interface ReportsViewProps {
  transactions: Transaction[];
  selectedMonth: string;
  availableMonths: string[];
  onSelectMonth: (month: string) => void;
  currency: CurrencyCode;
  onExportMonthCSV: (txs: Transaction[], monthLabel: string) => void;
  onExportAllCSV: () => void;
}

type ReportTab = 'categories' | 'transactions';

export const ReportsView: React.FC<ReportsViewProps> = React.memo(({
  transactions,
  selectedMonth,
  availableMonths,
  onSelectMonth,
  currency,
  onExportMonthCSV,
}) => {
  useDiscreetMode();
  const [activeTab, setActiveTab] = useState<ReportTab>('categories');

  const monthTransactions = useMemo(
    () =>
      transactions
        .filter((t) => getMonthKey(t.date) === selectedMonth)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [transactions, selectedMonth]
  );

  const metrics = useMemo(
    () => calculateMonthMetrics(transactions, selectedMonth),
    [transactions, selectedMonth]
  );

  const breakdown = useMemo(
    () => calculateCategoryBreakdown(transactions, selectedMonth, 'this_month', 12),
    [transactions, selectedMonth]
  );

  const savingsRate =
    metrics.totalIncome > 0
      ? Math.round((metrics.savings / metrics.totalIncome) * 100)
      : 0;

  return (
    <div className="space-y-4 sm:space-y-5 max-w-4xl">
      {/* Header & Compact Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div className="min-w-0">
          <h1 className="font-display text-[22px] sm:text-[26px] font-bold tracking-tight text-[#181C19] dark:text-[#EDF2EE] leading-tight">
            Financial Reports
          </h1>
          <p className="text-xs sm:text-sm text-[#647067] dark:text-[#96A399] mt-0.5 leading-snug">
            Monthly summary &amp; CSV exports.
          </p>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <select
            aria-label="Report month"
            value={selectedMonth}
            onChange={(e) => onSelectMonth(e.target.value)}
            className="flex-1 sm:flex-none min-w-0 h-8 sm:h-9 px-2.5 sm:px-3 rounded-lg bg-white dark:bg-[#151B17] border border-[#E2E6E0] dark:border-[#263029] text-xs font-medium text-[#181C19] dark:text-[#EDF2EE] focus:outline-none focus:border-[#144E2D] dark:focus:border-[#4ADE80]"
          >
            {availableMonths.map((m) => (
              <option key={m} value={m}>
                {formatMonthLabel(m)}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => window.print()}
            aria-label="Print report"
            className="inline-flex items-center justify-center gap-1.5 h-8 sm:h-9 px-2.5 sm:px-3 rounded-lg bg-white dark:bg-[#151B17] border border-[#E2E6E0] dark:border-[#263029] text-xs font-semibold text-[#181C19] dark:text-[#EDF2EE] hover:bg-[#F3F5F2] dark:hover:bg-[#1C241F] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>

          <button
            type="button"
            onClick={() => onExportMonthCSV(monthTransactions, selectedMonth)}
            className="inline-flex items-center justify-center gap-1.5 h-8 sm:h-9 px-2.5 sm:px-3 rounded-lg bg-[#144E2D] hover:bg-[#0E3A21] dark:bg-[#1E6B3F] dark:hover:bg-[#185733] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* Unified Monthly Summary Card */}
      <section className="rounded-2xl bg-[#EAF4EC] dark:bg-[#14251B] border border-[#D4E7D7] dark:border-[#21392B] p-4 sm:p-5 space-y-4">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#4C5C50] dark:text-[#96A399]">
            {formatMonthLabel(selectedMonth)} · {monthTransactions.length}{' '}
            {monthTransactions.length === 1 ? 'entry' : 'entries'}
          </p>
          <p className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-[#181C19] dark:text-[#EDF2EE] tabular-nums mt-0.5 leading-tight">
            {formatCurrency(metrics.savings, currency)}
          </p>
          <p className="text-[11px] sm:text-xs text-[#4C5C50] dark:text-[#96A399] mt-0.5">
            Net Savings
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 pt-3 border-t border-[#D4E7D7] dark:border-[#21392B]">
          <div className="min-w-0">
            <p className="text-[11px] text-[#4C5C50] dark:text-[#96A399]">Income</p>
            <p className="font-display text-sm sm:text-base font-bold text-[#15803D] dark:text-[#4ADE80] tabular-nums truncate mt-0.5">
              {formatCurrency(metrics.totalIncome, currency)}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-[#4C5C50] dark:text-[#96A399]">Expenses</p>
            <p className="font-display text-sm sm:text-base font-bold text-[#DC2626] dark:text-[#F87171] tabular-nums truncate mt-0.5">
              {formatCurrency(metrics.totalExpenses, currency)}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-[#4C5C50] dark:text-[#96A399]">Saved</p>
            <p className="font-display text-sm sm:text-base font-bold text-[#144E2D] dark:text-[#6EE7B7] tabular-nums mt-0.5">
              {savingsRate}%
            </p>
          </div>
        </div>
      </section>

      {/* Detail Panel with Clean Tab Switcher */}
      <section className="bg-white dark:bg-[#141A16] rounded-2xl border border-[#EAECE8] dark:border-[#232B25] overflow-hidden">
        {/* Tab Bar */}
        <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-[#EAECE8] dark:border-[#222A24] no-print">
          <div className="inline-flex p-0.5 rounded-lg bg-[#F1F3EF] dark:bg-[#1B231E]">
            <button
              type="button"
              onClick={() => setActiveTab('categories')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'categories'
                  ? 'bg-white dark:bg-[#141A16] text-[#181C19] dark:text-[#EDF2EE] shadow-xs'
                  : 'text-[#647067] dark:text-[#96A399] hover:text-[#181C19] dark:hover:text-[#EDF2EE]'
              }`}
            >
              Categories ({breakdown.allItems.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('transactions')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'transactions'
                  ? 'bg-white dark:bg-[#141A16] text-[#181C19] dark:text-[#EDF2EE] shadow-xs'
                  : 'text-[#647067] dark:text-[#96A399] hover:text-[#181C19] dark:hover:text-[#EDF2EE]'
              }`}
            >
              Transactions ({monthTransactions.length})
            </button>
          </div>

          <span className="hidden sm:inline text-xs text-[#647067] dark:text-[#96A399] tabular-nums">
            {formatMonthLabel(selectedMonth)}
          </span>
        </div>

        {/* Categories View */}
        <div className={activeTab === 'categories' ? 'block' : 'hidden print:block'}>
          <div className="hidden print:block px-4 pt-4 pb-2 border-b border-[#EAECE8]">
            <h2 className="font-display text-sm font-bold text-[#181C19]">
              Expenses by Category
            </h2>
          </div>

          {breakdown.allItems.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-xs sm:text-sm text-[#6B756D] dark:text-[#8E9B92]">
                No expenses recorded for {formatMonthLabel(selectedMonth)}.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#F0F2EF] dark:divide-[#1F2722]">
              {breakdown.allItems.map((row) => (
                <div key={row.category} className="px-4 py-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs sm:text-[13px] font-medium text-[#181C19] dark:text-[#EDF2EE] truncate">
                      {row.category}
                    </span>
                    <div className="flex items-center gap-2 shrink-0 tabular-nums">
                      <span className="text-[11px] text-[#647067] dark:text-[#96A399]">
                        {row.percentage}%
                      </span>
                      <span className="text-xs sm:text-[13px] font-semibold text-[#181C19] dark:text-[#EDF2EE]">
                        {formatCurrency(row.amount, currency)}
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#EFF2EE] dark:bg-[#1E2621] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.max(3, row.percentage)}%`,
                        backgroundColor: row.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Transactions View */}
        <div className={activeTab === 'transactions' ? 'block' : 'hidden print:block'}>
          <div className="hidden print:block px-4 pt-5 pb-2 border-t border-[#EAECE8]">
            <h2 className="font-display text-sm font-bold text-[#181C19]">
              Statement Transactions
            </h2>
          </div>

          {monthTransactions.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-xs sm:text-sm text-[#6B756D] dark:text-[#8E9B92]">
                No transactions recorded for {formatMonthLabel(selectedMonth)}.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile List */}
              <div className="md:hidden print:hidden divide-y divide-[#F0F2EF] dark:divide-[#1F2722]">
                {monthTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="px-4 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-[#181C19] dark:text-[#EDF2EE] truncate">
                        {tx.title}
                      </p>
                      <p className="text-[11px] text-[#647067] dark:text-[#96A399] truncate">
                        {formatShortDate(tx.date)} · {tx.category} · {tx.paymentMethod}
                      </p>
                    </div>
                    <span
                      className={`text-[13px] font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                        tx.type === 'income'
                          ? 'text-[#15803D] dark:text-[#4ADE80]'
                          : 'text-[#DC2626] dark:text-[#F87171]'
                      }`}
                    >
                      {formatSignedCurrency(tx.amount, tx.type, currency)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Desktop / Print Table */}
              <div className="hidden md:block print:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-[#FAFBF9] dark:bg-[#18201B] border-b border-[#EAECE8] dark:border-[#232B25] font-semibold text-[#647067] dark:text-[#96A399]">
                      <th className="py-2.5 px-4">Date</th>
                      <th className="py-2.5 px-4">Title</th>
                      <th className="py-2.5 px-4">Category</th>
                      <th className="py-2.5 px-4">Method</th>
                      <th className="py-2.5 px-4 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F2EF] dark:divide-[#1F2722]">
                    {monthTransactions.map((tx) => (
                      <tr
                        key={tx.id}
                        className="hover:bg-[#FAFBF9] dark:hover:bg-[#18201B] transition-colors"
                      >
                        <td className="py-2.5 px-4 tabular-nums text-[#647067] dark:text-[#96A399] whitespace-nowrap">
                          {formatShortDate(tx.date)}
                        </td>
                        <td className="py-2.5 px-4 font-medium text-[#181C19] dark:text-[#EDF2EE]">
                          {tx.title}
                          {tx.notes ? (
                            <span className="text-[#647067] dark:text-[#96A399] font-normal">
                              {' '}
                              — {tx.notes}
                            </span>
                          ) : null}
                        </td>
                        <td className="py-2.5 px-4 text-[#4D574F] dark:text-[#A3B0A7]">
                          {tx.category}
                        </td>
                        <td className="py-2.5 px-4 text-[#647067] dark:text-[#96A399]">
                          {tx.paymentMethod}
                        </td>
                        <td
                          className={`py-2.5 px-4 text-right font-semibold tabular-nums whitespace-nowrap ${
                            tx.type === 'income'
                              ? 'text-[#15803D] dark:text-[#4ADE80]'
                              : 'text-[#DC2626] dark:text-[#F87171]'
                          }`}
                        >
                          {formatSignedCurrency(tx.amount, tx.type, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
});

ReportsView.displayName = 'ReportsView';
