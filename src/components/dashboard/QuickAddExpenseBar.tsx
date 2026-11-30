import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, ReceiptText } from 'lucide-react';
import { CurrencyCode, Transaction } from '../../types/finance';
import { getCategoryMeta } from '../../utils/categories';
import { formatQuickPreviewAmount, parseQuickExpense } from '../../utils/quickAddParser';
import { unlockTransactionAudio } from '../../utils/sound';

interface QuickAddExpenseBarProps {
  currency: CurrencyCode;
  defaultDate: string;
  onQuickAdd: (data: Omit<Transaction, 'id' | 'createdAt'>) => void | Promise<void>;
}

export const QuickAddExpenseBar: React.FC<QuickAddExpenseBarProps> = React.memo(({
  currency,
  defaultDate,
  onQuickAdd,
}) => {
  const [input, setInput] = useState('');
  const [errorHint, setErrorHint] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const parsed = useMemo(() => parseQuickExpense(input), [input]);
  const meta = parsed ? getCategoryMeta(parsed.category) : null;
  const CategoryIcon = meta?.Icon;

  useEffect(() => {
    if (!errorHint) return;
    const timer = window.setTimeout(() => {
      setErrorHint(null);
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [errorHint]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;

    const trimmed = input.trim();
    if (!trimmed) {
      setErrorHint('Type an expense...');
      return;
    }

    const result = parseQuickExpense(trimmed);
    if (!result) {
      setErrorHint('Include both a title and amount (e.g., "Chai 20").');
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setErrorHint(null);
    unlockTransactionAudio();

    setInput('');

    void Promise.resolve(
      onQuickAdd({
        title: result.title,
        amount: result.amount,
        type: 'expense',
        category: result.category,
        date: defaultDate,
        paymentMethod: 'UPI',
      })
    ).finally(() => {
      submittingRef.current = false;
      setSubmitting(false);
    });
  };

  return (
    <section aria-label="Quick Add Expense" className="sm:hidden">
      <form
        onSubmit={handleSubmit}
        className="w-full bg-white dark:bg-[#141A16] rounded-2xl border border-[#EAECE8] dark:border-[#232B25] px-3 py-2 shadow-2xs"
      >
        <div className="flex items-center gap-2 sm:gap-2.5">
          <div
            className="w-7 h-7 rounded-lg bg-[#F3F6F3] dark:bg-[#1B241E] border border-[#E2E7E2] dark:border-[#2A352E] flex items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <ReceiptText className="w-3.5 h-3.5 text-[#144E2D] dark:text-[#6EE7B7]" strokeWidth={2} />
          </div>

          <input
            type="text"
            value={input}
            maxLength={140}
            aria-label="Quick Add Expense"
            onChange={(e) => {
              setInput(e.target.value);
              if (errorHint) setErrorHint(null);
            }}
            placeholder="Quick add : Food 50 Travel 100"
            className="flex-1 min-w-0 h-7 bg-transparent text-xs sm:text-[12.5px] text-[#181C19] dark:text-[#EDF2EE] placeholder:text-xs placeholder:text-[#7B857D] dark:placeholder:text-[#7D8C82] focus:outline-none"
          />

          <button
            type="submit"
            disabled={submitting}
            className="h-7 px-2.5 rounded-lg bg-[#144E2D] hover:bg-[#0E3A21] dark:bg-[#1E6B3F] dark:hover:bg-[#185733] text-white text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 transition-colors active:scale-[0.97] cursor-pointer touch-manipulation disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap"
          >
            <Plus className="w-3 h-3 shrink-0" strokeWidth={2.5} />
            <span>Add</span>
          </button>
        </div>

        {(parsed || errorHint) && (
          <div className="mt-1.5 pt-1.5 border-t border-[#F0F2EF] dark:border-[#1E2621] flex items-center justify-between gap-2 text-xs">
            {parsed && meta && CategoryIcon ? (
              <>
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-medium shrink-0 ${meta.bgClass} ${meta.iconColorClass}`}
                  >
                    <CategoryIcon className="w-3 h-3 shrink-0" />
                    <span>{parsed.category}</span>
                  </span>
                  <span className="font-medium text-[#181C19] dark:text-[#EDF2EE] truncate">
                    {parsed.title}
                  </span>
                </div>
                <span className="font-display font-bold text-[#DC2626] dark:text-[#F87171] tabular-nums shrink-0">
                  -{formatQuickPreviewAmount(parsed.amount, currency)}
                </span>
              </>
            ) : (
              <p className="text-[#B45309] dark:text-[#FBBF24] font-medium">
                {errorHint}
              </p>
            )}
          </div>
        )}
      </form>
    </section>
  );
});

QuickAddExpenseBar.displayName = 'QuickAddExpenseBar';
