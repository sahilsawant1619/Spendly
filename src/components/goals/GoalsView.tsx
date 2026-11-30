import React, { useState } from 'react';
import { Edit3, Plus, Target, Trash2, Wallet } from 'lucide-react';
import { CurrencyCode, FinancialGoal } from '../../types/finance';
import { useDiscreetMode } from '../../utils/discreetContext';
import { formatCurrency, formatShortDate } from '../../utils/finance';

interface GoalsViewProps {
  goals: FinancialGoal[];
  currency: CurrencyCode;
  monthlyBudget: number;
  currentMonthExpenses: number;
  onOpenBudgetModal: () => void;
  onAddGoal: () => void;
  onEditGoal: (goal: FinancialGoal) => void;
  onDeleteGoal: (id: string) => void;
  onContributeGoal: (id: string, delta: number) => void;
}

export const GoalsView: React.FC<GoalsViewProps> = React.memo(({
  goals,
  currency,
  monthlyBudget,
  currentMonthExpenses,
  onOpenBudgetModal,
  onAddGoal,
  onEditGoal,
  onDeleteGoal,
  onContributeGoal,
}) => {
  useDiscreetMode();
  const [contribGoalId, setContribGoalId] = useState<string | null>(null);
  const [contribAmount, setContribAmount] = useState('');

  const budgetPct =
    monthlyBudget > 0 ? Math.min(100, Math.round((currentMonthExpenses / monthlyBudget) * 100)) : 0;
  const isOverBudget = monthlyBudget > 0 && currentMonthExpenses > monthlyBudget;

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-[22px] sm:text-[26px] font-bold tracking-tight text-[#181C19] dark:text-[#EDF2EE] leading-tight">
            Goals &amp; Budget
          </h1>
          <p className="text-[12.5px] sm:text-sm text-[#647067] dark:text-[#96A399] mt-0.5">
            <span className="sm:hidden">Budget ceiling &amp; savings targets</span>
            <span className="hidden sm:inline">
              Track your monthly spending ceiling and savings milestones.
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={onAddGoal}
          className="inline-flex items-center justify-center gap-1 sm:gap-1.5 h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-full sm:rounded-lg bg-[#144E2D] hover:bg-[#0E3A21] dark:bg-[#1E6B3F] dark:hover:bg-[#185733] text-white text-[11.5px] sm:text-xs font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap shadow-xs sm:shadow-none"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Goal</span>
        </button>
      </div>

      {/* Monthly Budget Summary */}
      <section className="rounded-2xl bg-[#EAF4EC] dark:bg-[#14251B] border border-[#D4E7D7] dark:border-[#21392B] sm:bg-white sm:dark:bg-[#141A16] sm:border-[#EAECE8] sm:dark:border-[#232B25] p-4 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-full sm:rounded-xl bg-white/80 dark:bg-[#1E3829] sm:bg-[#E7F1E9] sm:dark:bg-[#1A3323] flex items-center justify-center shrink-0">
              <Wallet className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-[#144E2D] dark:text-[#6EE7B7]" />
            </div>
            <h2 className="font-display text-[13.5px] sm:text-base font-semibold sm:font-bold text-[#181C19] dark:text-[#EDF2EE] truncate">
              <span className="sm:hidden">Monthly Budget</span>
              <span className="hidden sm:inline">Monthly Spending Budget</span>
            </h2>
          </div>

          <button
            type="button"
            onClick={onOpenBudgetModal}
            className="h-7 sm:h-9 px-3 sm:px-4 rounded-full sm:rounded-xl bg-white/85 dark:bg-[#1D3225] sm:bg-transparent sm:dark:bg-transparent border border-[#C9DEC9] dark:border-[#2A4635] sm:border-[#E2E6E0] sm:dark:border-[#2A342D] text-[11.5px] sm:text-xs font-semibold text-[#144E2D] sm:text-[#181C19] dark:text-[#EDF2EE] hover:bg-white dark:hover:bg-[#233E2D] sm:hover:bg-[#F4F6F3] sm:dark:hover:bg-[#1E2621] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            {monthlyBudget > 0 ? 'Adjust' : 'Set Budget'}
          </button>
        </div>

        <div className="mt-3 sm:mt-4">
          {monthlyBudget > 0 ? (
            <>
              <div className="flex items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-1.5 min-w-0 flex-wrap">
                  <span className="font-display text-[23px] sm:text-2xl font-bold tracking-tight text-[#181C19] dark:text-[#EDF2EE] tabular-nums">
                    {formatCurrency(currentMonthExpenses, currency)}
                  </span>
                  <span className="text-xs sm:text-sm text-[#4C5C50] sm:text-[#647067] dark:text-[#96A399] tabular-nums">
                    of {formatCurrency(monthlyBudget, currency)}
                  </span>
                </div>
                <span
                  className={`text-xs font-semibold tabular-nums shrink-0 ${
                    isOverBudget
                      ? 'text-[#DC2626] dark:text-[#F87171]'
                      : 'text-[#144E2D] dark:text-[#6EE7B7]'
                  }`}
                >
                  {budgetPct}% used
                </span>
              </div>

              <div className="mt-2.5 h-2 rounded-full bg-white/80 dark:bg-[#1E3226] sm:bg-[#EFF2EE] sm:dark:bg-[#1E2621] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    isOverBudget ? 'bg-[#DC2626]' : 'bg-[#144E2D] dark:bg-[#34D399]'
                  }`}
                  style={{ width: `${budgetPct}%` }}
                />
              </div>

              <p className="mt-2 text-[11.5px] sm:text-xs text-[#4C5C50] sm:text-[#647067] dark:text-[#96A399] tabular-nums">
                {isOverBudget
                  ? `${formatCurrency(currentMonthExpenses - monthlyBudget, currency)} over monthly limit`
                  : `${formatCurrency(monthlyBudget - currentMonthExpenses, currency)} remaining this month`}
              </p>
            </>
          ) : (
            <p className="text-xs sm:text-sm text-[#4C5C50] sm:text-[#647067] dark:text-[#96A399]">
              No monthly budget limit set yet. Tap Set Budget to add a spending cap.
            </p>
          )}
        </div>
      </section>

      {/* Savings Goals Section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="font-display text-[15px] sm:text-base font-bold text-[#181C19] dark:text-[#EDF2EE]">
            Savings Goals
          </h2>
          {goals.length > 0 && (
            <span className="text-xs font-medium text-[#647067] dark:text-[#96A399] tabular-nums">
              {goals.length} {goals.length === 1 ? 'target' : 'targets'}
            </span>
          )}
        </div>

        {goals.length === 0 ? (
          <div className="py-8 px-4 sm:bg-white sm:dark:bg-[#141A16] sm:rounded-2xl sm:border sm:border-[#EAECE8] sm:dark:border-[#232B25] sm:py-12 sm:px-6 text-center flex flex-col items-center">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full sm:rounded-2xl bg-[#E8F1E9] dark:bg-[#1B3324] flex items-center justify-center mb-2.5 sm:mb-3">
              <Target className="w-4 h-4 sm:w-5 sm:h-5 text-[#144E2D] dark:text-[#6EE7B7]" />
            </div>
            <h3 className="font-display text-[14.5px] sm:text-base font-bold text-[#181C19] dark:text-[#EDF2EE] mb-3.5 sm:mb-4">
              No savings goals yet
            </h3>
            <button
              type="button"
              onClick={onAddGoal}
              className="h-8 sm:h-9 px-3.5 sm:px-4 rounded-full sm:rounded-xl bg-[#144E2D] hover:bg-[#0E3A21] dark:bg-[#1E6B3F] dark:hover:bg-[#185733] text-white text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap"
            >
              Create First Goal
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#E7EAE5] dark:divide-[#1F2722] md:divide-y-0 md:grid md:grid-cols-2 xl:grid-cols-3 md:gap-4">
            {goals.map((goal) => {
              const pct = Math.min(
                100,
                Math.round((goal.currentAmount / Math.max(1, goal.targetAmount)) * 100)
              );
              const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
              const isAdding = contribGoalId === goal.id;

              return (
                <div
                  key={goal.id}
                  className="py-4 first:pt-1 last:pb-2 md:py-5 md:first:pt-5 md:last:pb-5 md:px-5 md:bg-white md:dark:bg-[#141A16] md:rounded-2xl md:border md:border-[#EAECE8] md:dark:border-[#232B25] flex flex-col justify-between space-y-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-display text-[15px] sm:text-base font-bold text-[#181C19] dark:text-[#EDF2EE] truncate">
                          {goal.title}
                        </h3>
                        <p className="text-xs text-[#647067] dark:text-[#96A399] mt-0.5 truncate">
                          {goal.category} · {formatShortDate(goal.deadline)}
                        </p>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0 -mr-1.5 md:mr-0">
                        <button
                          type="button"
                          onClick={() => onEditGoal(goal)}
                          aria-label={`Edit ${goal.title}`}
                          className="w-10 h-10 md:w-8 md:h-8 rounded-full md:rounded-lg flex items-center justify-center text-[#555F57] dark:text-[#96A399] hover:bg-[#EEF1ED] dark:hover:bg-[#1E2621] cursor-pointer transition-colors"
                        >
                          <Edit3 className="w-4 h-4 md:w-3.5 md:h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteGoal(goal.id)}
                          aria-label={`Delete ${goal.title}`}
                          className="w-10 h-10 md:w-8 md:h-8 rounded-full md:rounded-lg flex items-center justify-center text-[#DC2626] dark:text-[#F87171] hover:bg-[#FDF2F2] dark:hover:bg-[#2F1A1D] cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-4 h-4 md:w-3.5 md:h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-2.5 md:mt-3.5 flex items-baseline justify-between gap-2">
                      <div className="flex items-baseline gap-1.5 min-w-0">
                        <span className="font-display text-lg sm:text-xl font-bold text-[#181C19] dark:text-[#EDF2EE] tabular-nums">
                          {formatCurrency(goal.currentAmount, currency)}
                        </span>
                        <span className="text-xs text-[#647067] dark:text-[#96A399] tabular-nums truncate">
                          of {formatCurrency(goal.targetAmount, currency)}
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-[#144E2D] dark:text-[#6EE7B7] tabular-nums shrink-0">
                        {pct}%
                      </span>
                    </div>

                    <div className="mt-2 h-1.5 sm:h-2 rounded-full bg-[#ECEEEB] dark:bg-[#1E2621] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#144E2D] dark:bg-[#34D399] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {isAdding ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const amt = Number(contribAmount);
                        if (amt > 0) {
                          onContributeGoal(goal.id, Math.round(amt));
                        }
                        setContribGoalId(null);
                        setContribAmount('');
                      }}
                      className="flex flex-wrap sm:flex-nowrap items-center gap-2 pt-1"
                    >
                      <input
                        type="number"
                        min="1"
                        autoFocus
                        value={contribAmount}
                        onChange={(e) => setContribAmount(e.target.value)}
                        placeholder="Amount"
                        className="flex-1 min-w-[100px] h-10 sm:h-9 px-3.5 rounded-full sm:rounded-xl bg-white dark:bg-[#1B231E] border border-[#E2E6E0] dark:border-[#2A342D] text-base sm:text-xs text-[#181C19] dark:text-[#EDF2EE] tabular-nums focus:outline-none focus:border-[#144E2D]"
                      />
                      <button
                        type="submit"
                        className="px-4 h-10 sm:h-9 rounded-full sm:rounded-xl bg-[#144E2D] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Add
                      </button>
                      <button
                        type="button"
                        onClick={() => setContribGoalId(null)}
                        className="px-3.5 h-10 sm:h-9 rounded-full sm:rounded-xl border border-[#E2E6E0] dark:border-[#2A342D] text-xs font-medium text-[#353C37] dark:text-[#C5D1C8] cursor-pointer whitespace-nowrap"
                      >
                        Cancel
                      </button>
                    </form>
                  ) : (
                    <div className="flex items-center justify-between gap-2 pt-0.5 md:pt-2.5 md:border-t md:border-[#F0F2EF] md:dark:border-[#1F2722]">
                      <span className="text-xs text-[#6B756D] dark:text-[#8E9B92] tabular-nums truncate">
                        {remaining === 0
                          ? 'Goal reached!'
                          : `${formatCurrency(remaining, currency)} to go`}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setContribGoalId(goal.id);
                          setContribAmount('');
                        }}
                        className="h-8 px-3.5 rounded-full md:rounded-lg bg-[#EFF5F0] hover:bg-[#E2EDE4] dark:bg-[#1A2A20] dark:hover:bg-[#23382B] text-[#144E2D] dark:text-[#6EE7B7] text-xs font-semibold cursor-pointer transition-colors shrink-0 whitespace-nowrap"
                      >
                        + Contribute
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
});

GoalsView.displayName = 'GoalsView';

