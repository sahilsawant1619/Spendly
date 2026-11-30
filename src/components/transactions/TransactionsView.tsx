import React, { useDeferredValue, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Edit3,
  MoreVertical,
  Plus,
  Receipt,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  CurrencyCode,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  Transaction,
} from '../../types/finance';
import { getCategoryMeta } from '../../utils/categories';
import { useDiscreetMode } from '../../utils/discreetContext';
import {
  formatCurrency,
  formatMonthLabel,
  formatMonthShortYear,
  formatShortDate,
  formatShortMonthDay,
  formatSignedCurrency,
  getMonthKey,
} from '../../utils/finance';

interface TransactionsViewProps {
  transactions: Transaction[];
  currency: CurrencyCode;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  availableMonths: string[];
  onAddTransaction: (type?: 'expense' | 'income') => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
}

type SortOption = 'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc';

export const TransactionsView: React.FC<TransactionsViewProps> = React.memo(({
  transactions,
  currency,
  searchQuery,
  onSearchChange,
  availableMonths,
  onAddTransaction,
  onEditTransaction,
  onDeleteTransaction,
}) => {
  useDiscreetMode();
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('date_desc');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const deferredSearchQuery = useDeferredValue(searchQuery);

  const allCategories = useMemo(
    () => Array.from(new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES])),
    []
  );

  const filteredTransactions = useMemo(() => {
    const q = deferredSearchQuery.trim().toLowerCase();
    const list = transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
      if (monthFilter !== 'all' && getMonthKey(tx.date) !== monthFilter) return false;
      if (q) {
        const hay = `${tx.title} ${tx.category} ${tx.paymentMethod} ${tx.notes || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      switch (sortBy) {
        case 'date_asc':
          return a.date.localeCompare(b.date) || a.createdAt - b.createdAt;
        case 'amount_desc':
          return b.amount - a.amount;
        case 'amount_asc':
          return a.amount - b.amount;
        case 'date_desc':
        default:
          return b.date.localeCompare(a.date) || b.createdAt - a.createdAt;
      }
    });
  }, [transactions, typeFilter, categoryFilter, monthFilter, deferredSearchQuery, sortBy]);

  const summary = useMemo(() => {
    const income = filteredTransactions
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const expense = filteredTransactions
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);
    return {
      income,
      expense,
      net: income - expense,
      count: filteredTransactions.length,
    };
  }, [filteredTransactions]);

  const resetFilters = () => {
    setTypeFilter('all');
    setCategoryFilter('all');
    setMonthFilter('all');
    onSearchChange('');
  };

  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  return (
    <div className="space-y-3.5 sm:space-y-6">
      {/* Page Heading & Actions */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-[22px] sm:text-[26px] font-bold tracking-tight text-[#181C19] dark:text-[#EDF2EE] leading-tight">
            Transactions
          </h1>
          <p className="text-[13px] sm:text-sm text-[#647067] dark:text-[#96A399] mt-1 leading-snug">
            <span className="sm:hidden">Manage your recorded entries.</span>
            <span className="hidden sm:inline">Search, filter, edit, and export every recorded entry.</span>
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onAddTransaction('expense')}
            className="inline-flex items-center justify-center gap-1 sm:gap-2 h-[34px] sm:h-10 px-3 sm:px-4 rounded-full sm:rounded-xl bg-[#144E2D] hover:bg-[#0E3A21] dark:bg-[#1E6B3F] dark:hover:bg-[#185733] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shadow-xs sm:shadow-none"
          >
            <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>Add</span>
            <span className="hidden sm:inline">Transaction</span>
          </button>
        </div>
      </div>

      {/* Filtered Summary Strip — Desktop & Tablet only */}
      <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-[#141A16] rounded-2xl border border-[#EAECE8] dark:border-[#232B25] p-4">
          <p className="text-xs font-medium text-[#647067] dark:text-[#96A399]">
            Matching Entries
          </p>
          <p className="font-display text-xl font-bold text-[#181C19] dark:text-[#EDF2EE] tabular-nums mt-1">
            {summary.count}
          </p>
        </div>
        <div className="bg-white dark:bg-[#141A16] rounded-2xl border border-[#EAECE8] dark:border-[#232B25] p-4">
          <p className="text-xs font-medium text-[#647067] dark:text-[#96A399]">
            Filtered Income
          </p>
          <p className="font-display text-xl font-bold text-[#15803D] dark:text-[#4ADE80] tabular-nums mt-1 truncate">
            {formatCurrency(summary.income, currency)}
          </p>
        </div>
        <div className="bg-white dark:bg-[#141A16] rounded-2xl border border-[#EAECE8] dark:border-[#232B25] p-4">
          <p className="text-xs font-medium text-[#647067] dark:text-[#96A399]">
            Filtered Expenses
          </p>
          <p className="font-display text-xl font-bold text-[#DC2626] dark:text-[#F87171] tabular-nums mt-1 truncate">
            {formatCurrency(summary.expense, currency)}
          </p>
        </div>
        <div className="bg-white dark:bg-[#141A16] rounded-2xl border border-[#EAECE8] dark:border-[#232B25] p-4">
          <p className="text-xs font-medium text-[#647067] dark:text-[#96A399]">
            Net Cash Flow
          </p>
          <p
            className={`font-display text-xl font-bold tabular-nums mt-1 truncate ${
              summary.net >= 0
                ? 'text-[#144E2D] dark:text-[#6EE7B7]'
                : 'text-[#DC2626] dark:text-[#F87171]'
            }`}
          >
            {formatCurrency(summary.net, currency)}
          </p>
        </div>
      </div>

      {/* Mobile Search + Compact Horizontal Filter Pills */}
      <div className="md:hidden space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-[#6B756D] dark:text-[#8E9B92] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search transactions..."
            aria-label="Search transactions"
            className="w-full h-11 pl-10 pr-9 rounded-2xl bg-[#EFF1EE] dark:bg-[#171F1A] border border-transparent focus:border-[#144E2D] dark:focus:border-[#4ADE80] text-base text-[#181C19] dark:text-[#EDF2EE] placeholder:text-[#6E7870] focus:outline-none transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full text-[#6E7870]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {(['all', 'expense', 'income'] as const).map((t) => {
            const active = typeFilter === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`h-9 px-3.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#144E2D] text-white shadow-2xs'
                    : 'bg-[#EFF1EE] dark:bg-[#19211C] text-[#353C37] dark:text-[#C5D1C8]'
                }`}
              >
                {t === 'all' ? 'All' : t === 'expense' ? 'Expense' : 'Income'}
              </button>
            );
          })}

          <select
            aria-label="Filter by month"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className={`h-9 px-3 rounded-full text-xs font-medium focus:outline-none shrink-0 cursor-pointer ${
              monthFilter !== 'all'
                ? 'bg-[#E7F1E9] dark:bg-[#1A3323] text-[#144E2D] dark:text-[#6EE7B7] font-semibold'
                : 'bg-[#EFF1EE] dark:bg-[#19211C] text-[#353C37] dark:text-[#C5D1C8]'
            }`}
          >
            <option value="all">All Months</option>
            {availableMonths.map((m) => (
              <option key={m} value={m}>
                {formatMonthShortYear(m)}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className={`h-9 px-3 rounded-full text-xs font-medium focus:outline-none shrink-0 cursor-pointer ${
              categoryFilter !== 'all'
                ? 'bg-[#E7F1E9] dark:bg-[#1A3323] text-[#144E2D] dark:text-[#6EE7B7] font-semibold'
                : 'bg-[#EFF1EE] dark:bg-[#19211C] text-[#353C37] dark:text-[#C5D1C8]'
            }`}
          >
            <option value="all">Category</option>
            {allCategories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort transactions"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="h-9 px-3 rounded-full bg-[#EFF1EE] dark:bg-[#19211C] text-xs font-medium text-[#353C37] dark:text-[#C5D1C8] focus:outline-none shrink-0 cursor-pointer"
          >
            <option value="date_desc">Newest</option>
            <option value="date_asc">Oldest</option>
            <option value="amount_desc">Highest</option>
            <option value="amount_asc">Lowest</option>
          </select>
        </div>
      </div>

      {/* Desktop Filters Toolbar */}
      <div className="hidden md:block bg-white dark:bg-[#141A16] rounded-2xl border border-[#EAECE8] dark:border-[#232B25] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Type Tabs */}
          <div className="inline-flex p-1 rounded-xl bg-[#F4F6F3] dark:bg-[#1B231E] border border-[#E6EAE4] dark:border-[#27312A]">
            {(['all', 'expense', 'income'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer whitespace-nowrap text-center ${
                  typeFilter === t
                    ? 'bg-[#144E2D] text-white'
                    : 'text-[#4D574F] dark:text-[#A3B0A7] hover:text-[#181C19] dark:hover:text-white'
                }`}
              >
                {t === 'all' ? 'All Types' : t === 'expense' ? 'Expenses' : 'Income'}
              </button>
            ))}
          </div>

          {/* Selects Row */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Category Dropdown */}
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-9 px-3 rounded-xl bg-[#FAFBF9] dark:bg-[#1B231E] border border-[#E2E6E0] dark:border-[#2A342D] text-xs font-medium text-[#181C19] dark:text-[#EDF2EE] focus:outline-none focus:border-[#144E2D] min-w-0"
            >
              <option value="all">Category: All</option>
              {allCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            {/* Month Dropdown */}
            <select
              aria-label="Filter by month"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="h-9 px-3 rounded-xl bg-[#FAFBF9] dark:bg-[#1B231E] border border-[#E2E6E0] dark:border-[#2A342D] text-xs font-medium text-[#181C19] dark:text-[#EDF2EE] focus:outline-none focus:border-[#144E2D] min-w-0"
            >
              <option value="all">Month: All</option>
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {formatMonthLabel(m)}
                </option>
              ))}
            </select>

            {/* Sort */}
            <div className="flex items-center gap-1.5 min-w-0">
              <ArrowUpDown className="w-3.5 h-3.5 text-[#647067] shrink-0" />
              <select
                aria-label="Sort transactions"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="h-9 px-3 rounded-xl bg-[#FAFBF9] dark:bg-[#1B231E] border border-[#E2E6E0] dark:border-[#2A342D] text-xs font-medium text-[#181C19] dark:text-[#EDF2EE] focus:outline-none focus:border-[#144E2D] min-w-0"
              >
                <option value="date_desc">Newest</option>
                <option value="date_asc">Oldest</option>
                <option value="amount_desc">Highest</option>
                <option value="amount_asc">Lowest</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Transaction Table / Unboxed Mobile List */}
      <div className="md:bg-white md:dark:bg-[#141A16] md:rounded-2xl md:border md:border-[#EAECE8] md:dark:border-[#232B25] md:overflow-hidden">
        {filteredTransactions.length === 0 ? (
          <div className="py-12 sm:py-14 px-5 sm:px-6 text-center flex flex-col items-center">
            <div className="w-12 h-12 rounded-2xl bg-[#F2F5F2] dark:bg-[#1C241F] flex items-center justify-center mb-3">
              <Receipt className="w-6 h-6 text-[#647067] dark:text-[#8E9B92]" />
            </div>
            <p className="font-display text-base font-bold text-[#181C19] dark:text-[#EDF2EE]">
              No matching transactions
            </p>
            <p className="text-sm text-[#6B756D] dark:text-[#8E9B92] mt-1 max-w-sm">
              {transactions.length === 0
                ? 'Your ledger is currently empty. Record your first income or expense to begin tracking.'
                : 'Try adjusting your search query, category, or month filter.'}
            </p>
            <div className="mt-4 flex items-center gap-3">
              {transactions.length > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-4 py-2.5 sm:py-2 rounded-xl border border-[#E2E6E0] dark:border-[#2A342D] text-xs font-semibold text-[#181C19] dark:text-[#EDF2EE] cursor-pointer"
                >
                  Clear Filters
                </button>
              )}
              <button
                type="button"
                onClick={() => onAddTransaction('expense')}
                className="px-4 py-2.5 sm:py-2 rounded-xl bg-[#144E2D] hover:bg-[#0E3A21] text-white text-xs font-semibold cursor-pointer"
              >
                Add Transaction
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EAECE8] dark:border-[#222A24] bg-[#FAFBF9] dark:bg-[#18201B] text-[12px] font-semibold text-[#647067] dark:text-[#96A399]">
                    <th className="py-3.5 px-5">Transaction</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Method</th>
                    <th className="py-3.5 px-4">Date</th>
                    <th className="py-3.5 px-4 text-right">Amount</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F2EF] dark:divide-[#1F2722]">
                  {filteredTransactions.map((tx) => {
                    const meta = getCategoryMeta(tx.category);
                    const Icon = meta.Icon;
                    const isConfirming = confirmDeleteId === tx.id;
                    return (
                      <tr
                        key={tx.id}
                        className="hover:bg-[#FAFBF9] dark:hover:bg-[#19211C] transition-colors"
                      >
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${meta.bgClass}`}
                            >
                              <Icon className={`w-4 h-4 ${meta.iconColorClass}`} />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#181C19] dark:text-[#EDF2EE] truncate">
                                {tx.title}
                              </p>
                              {tx.notes && (
                                <p className="text-xs text-[#6B756D] dark:text-[#8E9B92] truncate max-w-[260px]">
                                  {tx.notes}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-medium text-[#353C37] dark:text-[#C5D1C8]">
                          {tx.category}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#647067] dark:text-[#96A399]">
                          {tx.paymentMethod}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#647067] dark:text-[#96A399] whitespace-nowrap tabular-nums">
                          {formatShortDate(tx.date)}
                        </td>
                        <td
                          className={`py-3.5 px-4 text-sm font-bold text-right tabular-nums whitespace-nowrap ${
                            tx.type === 'income'
                              ? 'text-[#15803D] dark:text-[#4ADE80]'
                              : 'text-[#DC2626] dark:text-[#F87171]'
                          }`}
                        >
                          {formatSignedCurrency(tx.amount, tx.type, currency)}
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          {isConfirming ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteTransaction(tx.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-[#DC2626] text-white text-xs font-semibold cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2.5 py-1 rounded-lg border border-[#E2E6E0] dark:border-[#2A342D] text-xs font-medium text-[#4D574F] dark:text-[#A3B0A7] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onEditTransaction(tx)}
                                aria-label={`Edit ${tx.title}`}
                                className="p-2 rounded-lg text-[#4D574F] dark:text-[#A3B0A7] hover:bg-[#EFF2EE] dark:hover:bg-[#232D26] cursor-pointer"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(tx.id)}
                                aria-label={`Delete ${tx.title}`}
                                className="p-2 rounded-lg text-[#DC2626] dark:text-[#F87171] hover:bg-[#FDF2F2] dark:hover:bg-[#2F1A1D] cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Compact Unboxed Mobile List */}
            <div className="md:hidden divide-y divide-[#ECEEEB] dark:divide-[#1F2722]">
              {filteredTransactions.map((tx) => {
                const meta = getCategoryMeta(tx.category);
                const Icon = meta.Icon;
                const isConfirming = confirmDeleteId === tx.id;
                const isMenuOpen = openMenuId === tx.id;
                const metaLine = `${tx.category} · ${formatShortMonthDay(tx.date)}`;

                return (
                  <div key={tx.id} className="py-3.5">
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${meta.bgClass}`}
                        >
                          <Icon className={`w-[18px] h-[18px] ${meta.iconColorClass}`} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[14.5px] font-semibold text-[#181C19] dark:text-[#EDF2EE] truncate">
                            {tx.title}
                          </p>
                          <p className="text-[12px] text-[#6B756D] dark:text-[#8E9B92] truncate">
                            {metaLine}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <span
                          className={`text-[14.5px] font-bold tabular-nums whitespace-nowrap ${
                            tx.type === 'income'
                              ? 'text-[#15803D] dark:text-[#4ADE80]'
                              : 'text-[#DC2626] dark:text-[#F87171]'
                          }`}
                        >
                          {formatSignedCurrency(tx.amount, tx.type, currency)}
                        </span>

                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(null);
                              setOpenMenuId((prev) => (prev === tx.id ? null : tx.id));
                            }}
                            aria-label={`Actions for ${tx.title}`}
                            className="w-9 h-9 rounded-full flex items-center justify-center text-[#626C64] dark:text-[#A3B0A7] hover:bg-[#EAECE8] dark:hover:bg-[#1E2621] cursor-pointer"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>

                          {isMenuOpen && (
                            <div className="absolute right-0 mt-1 w-36 bg-white dark:bg-[#19201B] rounded-xl border border-[#E5E8E3] dark:border-[#2A342D] shadow-lg py-1 z-30">
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  onEditTransaction(tx);
                                }}
                                className="w-full px-3 py-2.5 text-left text-xs font-medium text-[#181C19] dark:text-[#EDF2EE] hover:bg-[#F4F6F3] dark:hover:bg-[#222B25] flex items-center gap-2 cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  setConfirmDeleteId(tx.id);
                                }}
                                className="w-full px-3 py-2.5 text-left text-xs font-medium text-[#DC2626] dark:text-[#F87171] hover:bg-[#FDF2F2] dark:hover:bg-[#2F1A1D] flex items-center gap-2 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {isConfirming && (
                      <div className="mt-2.5 pt-2 border-t border-[#F0F2EF] dark:border-[#1F2722] flex items-center justify-between gap-2 pl-12">
                        <span className="text-xs text-[#DC2626] dark:text-[#F87171] font-medium">
                          Delete this entry?
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteTransaction(tx.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#DC2626] text-white text-xs font-semibold cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-3 py-1.5 rounded-lg border border-[#E2E6E0] dark:border-[#2A342D] text-xs font-medium cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
});

TransactionsView.displayName = 'TransactionsView';
