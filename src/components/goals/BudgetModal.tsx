import React, { useEffect, useState } from 'react';
import { Wallet, X } from 'lucide-react';
import { CurrencyCode } from '../../types/finance';
import { useDiscreetMode } from '../../utils/discreetContext';
import { formatCurrency } from '../../utils/finance';

interface BudgetModalProps {
  isOpen: boolean;
  currentBudget: number;
  currentMonthExpenses: number;
  currency: CurrencyCode;
  onClose: () => void;
  onSave: (budget: number) => void;
}

export const BudgetModal: React.FC<BudgetModalProps> = React.memo(({
  isOpen,
  currentBudget,
  currentMonthExpenses,
  currency,
  onClose,
  onSave,
}) => {
  useDiscreetMode();
  const [value, setValue] = useState(String(currentBudget));
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setValue(String(currentBudget));
      setError('');
    }
  }, [isOpen, currentBudget]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(value);
    if (!Number.isFinite(num) || num < 0) {
      setError('Please enter a valid non-negative budget amount.');
      return;
    }
    if (num > 1_000_000_000) {
      setError('Monthly budget cannot exceed 1,000,000,000.');
      return;
    }
    onSave(Math.round(num));
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 sm:bg-black/45 sm:backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="budget-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white dark:bg-[#151B17] rounded-t-2xl sm:rounded-2xl border-t sm:border border-[#EAECE8] dark:border-[#263029] shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden flex justify-center pt-2.5 pb-0.5">
          <div className="w-9 h-1 rounded-full bg-[#DCE1DA] dark:bg-[#2F3A32]" />
        </div>
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 border-b border-[#EAECE8] dark:border-[#222A24]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#E7F1E9] dark:bg-[#1A3323] flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4 text-[#144E2D] dark:text-[#6EE7B7]" />
            </div>
            <h2
              id="budget-modal-title"
              className="font-display text-base sm:text-lg font-bold text-[#181C19] dark:text-[#EDF2EE]"
            >
              Monthly Spending Budget
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-[#6B756D] hover:bg-[#F2F5F2] dark:hover:bg-[#1F2722] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-4">
          <p className="text-xs sm:text-sm text-[#555F57] dark:text-[#A3B0A7]">
            Spent this month:{' '}
            <strong className="text-[#181C19] dark:text-[#EDF2EE] tabular-nums">
              {formatCurrency(currentMonthExpenses, currency)}
            </strong>
          </p>

          <div>
            <label
              htmlFor="monthly-budget-input"
              className="block text-xs font-semibold text-[#4D574F] dark:text-[#A3B0A7] mb-1.5"
            >
              Monthly Limit ({currency})
            </label>
            <input
              id="monthly-budget-input"
              type="number"
              inputMode="numeric"
              min="0"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="16000"
              className="w-full h-11 px-3.5 rounded-xl bg-[#FAFBF9] dark:bg-[#1B231E] border border-[#E2E6E0] dark:border-[#2A342D] text-base font-semibold text-[#181C19] dark:text-[#EDF2EE] tabular-nums focus:outline-none focus:border-[#144E2D]"
            />
            {error && (
              <p className="text-xs text-[#DC2626] dark:text-[#F87171] mt-1">{error}</p>
            )}
          </div>

          <div className="grid grid-cols-4 sm:flex sm:flex-wrap gap-2">
            {[12000, 16000, 20000, 30000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setValue(String(preset))}
                className="px-2 sm:px-3 py-2 sm:py-1.5 rounded-lg bg-[#F2F5F2] dark:bg-[#1E2621] hover:bg-[#E5ECE6] text-xs font-semibold text-[#144E2D] dark:text-[#6EE7B7] tabular-nums cursor-pointer"
              >
                {formatCurrency(preset, currency)}
              </button>
            ))}
          </div>

          <div className="pt-2 grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onClose}
              className="h-11 sm:h-auto px-4 sm:py-2.5 rounded-xl border border-[#E2E6E0] dark:border-[#2A342D] text-sm font-semibold text-[#353C37] dark:text-[#C5D1C8] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-11 sm:h-auto px-4 sm:px-5 sm:py-2.5 rounded-xl bg-[#144E2D] hover:bg-[#0E3A21] text-white text-sm font-semibold cursor-pointer"
            >
              Save Budget
            </button>
          </div>
        </form>
      </div>
    </div>
  );
});

BudgetModal.displayName = 'BudgetModal';
