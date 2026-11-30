import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  Edit3,
  MoreHorizontal,
  MoreVertical,
  Receipt,
  Trash2,
} from 'lucide-react';
import { CurrencyCode, Transaction } from '../../types/finance';
import { getCategoryMeta } from '../../utils/categories';
import { useDiscreetMode } from '../../utils/discreetContext';
import {
  formatShortDate,
  formatShortMonthDay,
  formatSignedCurrency,
} from '../../utils/finance';

interface RecentTransactionsProps {
  transactions: Transaction[];
  currency: CurrencyCode;
  onViewAll: () => void;
  onEdit: (tx: Transaction) => void;
  onDelete: (id: string) => void;
  onAddFirst: () => void;
}

export const RecentTransactions: React.FC<RecentTransactionsProps> = React.memo(({
  transactions,
  currency,
  onViewAll,
  onEdit,
  onDelete,
  onAddFirst,
}) => {
  useDiscreetMode();
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const displayed = transactions.slice(0, 4);

  return (
    <section
      aria-label="Recent Transactions"
      className="sm:bg-white sm:dark:bg-[#141A16] sm:rounded-2xl sm:border sm:border-[#EAECE8] sm:dark:border-[#232B25] sm:p-6 pt-1 sm:pt-6"
    >
      <div className="flex items-center justify-between gap-3 mb-2.5 sm:mb-4">
        <div className="flex items-center gap-2 sm:gap-0">
          <ArrowLeftRight className="sm:hidden w-4 h-4 text-[#144E2D] dark:text-[#6EE7B7] shrink-0" />
          <h2 className="font-display text-[15.5px] sm:text-[17px] font-bold text-[#181C19] dark:text-[#EDF2EE]">
            Recent Transactions
          </h2>
        </div>
        <button
          type="button"
          onClick={onViewAll}
          className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#144E2D] sm:text-[#181C19] dark:text-[#6EE7B7] sm:dark:text-[#D5DFD8] hover:text-[#144E2D] dark:hover:text-[#6EE7B7] transition-colors cursor-pointer whitespace-nowrap py-1"
        >
          <span>View All</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {displayed.length === 0 ? (
        <div className="py-7 sm:py-8 text-center flex flex-col items-center bg-white sm:bg-transparent dark:bg-[#141A16] sm:dark:bg-transparent rounded-2xl border sm:border-0 border-[#EAECE8] dark:border-[#232B25]">
          <div className="w-11 h-11 rounded-xl bg-[#F2F5F2] dark:bg-[#1C241F] flex items-center justify-center mb-2.5">
            <Receipt className="w-5 h-5 text-[#647067] dark:text-[#8E9B92]" />
          </div>
          <p className="text-sm font-semibold text-[#181C19] dark:text-[#EDF2EE]">
            No transactions found
          </p>
          <p className="text-xs text-[#6B756D] dark:text-[#8E9B92] mt-1 mb-3">
            Record an income or expense to see your activity here.
          </p>
          <button
            type="button"
            onClick={onAddFirst}
            className="px-4 py-2.5 sm:py-2 rounded-xl bg-[#144E2D] hover:bg-[#0E3A21] text-white text-xs font-semibold cursor-pointer"
          >
            Add Transaction
          </button>
        </div>
      ) : (
        <div className="divide-y divide-[#ECEEEB] dark:divide-[#1F2722]" ref={menuRef}>
          {displayed.map((tx) => {
            const meta = getCategoryMeta(tx.category);
            const Icon = meta.Icon;
            const desktopSubtitle = tx.notes?.trim()
              ? tx.notes
              : `${tx.category} · ${tx.paymentMethod}`;
            const mobileSubtitle = `${tx.category} · ${formatShortMonthDay(tx.date)}`;

            return (
              <div
                key={tx.id}
                className="py-3 first:pt-1.5 last:pb-1.5 flex items-center justify-between gap-2.5 sm:gap-3"
              >
                {/* Left Icon + Title */}
                <div className="flex items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
                  <div
                    className={`w-10 h-10 rounded-full sm:rounded-xl flex items-center justify-center shrink-0 ${meta.bgClass}`}
                  >
                    <Icon className={`w-[18px] h-[18px] ${meta.iconColorClass}`} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-[#181C19] dark:text-[#EDF2EE] truncate">
                      {tx.title}
                    </p>
                    <p className="sm:hidden text-[12px] text-[#6B756D] dark:text-[#8E9B92] truncate">
                      {mobileSubtitle}
                    </p>
                    <p className="hidden sm:block text-[12.5px] text-[#6B756D] dark:text-[#8E9B92] truncate">
                      {desktopSubtitle}
                    </p>
                  </div>
                </div>

                {/* Date (Desktop) */}
                <div className="hidden sm:block text-[13px] text-[#626C64] dark:text-[#96A399] whitespace-nowrap shrink-0">
                  {formatShortDate(tx.date)}
                </div>

                {/* Amount + Actions */}
                <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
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
                      onClick={() =>
                        setOpenMenuId((prev) => (prev === tx.id ? null : tx.id))
                      }
                      aria-label={`Actions for ${tx.title}`}
                      className="w-9 h-9 sm:w-8 sm:h-8 rounded-full sm:rounded-lg sm:bg-[#F4F6F3] sm:dark:bg-[#1D2520] hover:bg-[#EAECE8] dark:hover:bg-[#27312B] flex items-center justify-center text-[#626C64] dark:text-[#A3B0A7] transition-colors cursor-pointer"
                    >
                      <MoreVertical className="w-4 h-4 sm:hidden" />
                      <MoreHorizontal className="w-4 h-4 hidden sm:block" />
                    </button>

                    {openMenuId === tx.id && (
                      <div className="absolute right-0 mt-1.5 w-36 bg-white dark:bg-[#19201B] rounded-xl border border-[#E5E8E3] dark:border-[#2A342D] shadow-lg py-1 z-30">
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            onEdit(tx);
                          }}
                          className="w-full px-3 py-2.5 sm:py-2 text-left text-xs font-medium text-[#181C19] dark:text-[#EDF2EE] hover:bg-[#F4F6F3] dark:hover:bg-[#222B25] flex items-center gap-2 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            onDelete(tx.id);
                          }}
                          className="w-full px-3 py-2.5 sm:py-2 text-left text-xs font-medium text-[#DC2626] dark:text-[#F87171] hover:bg-[#FDF2F2] dark:hover:bg-[#2F1A1D] flex items-center gap-2 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
});

RecentTransactions.displayName = 'RecentTransactions';
