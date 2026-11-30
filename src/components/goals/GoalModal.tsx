import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { FinancialGoal } from '../../types/finance';

interface GoalModalProps {
  isOpen: boolean;
  editingGoal?: FinancialGoal | null;
  onClose: () => void;
  onSave: (data: Omit<FinancialGoal, 'id'>, existingId?: string) => void;
}

export const GoalModal: React.FC<GoalModalProps> = React.memo(({
  isOpen,
  editingGoal,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('');
  const [deadline, setDeadline] = useState('2027-06-30');
  const [category, setCategory] = useState('Savings');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingGoal) {
      setTitle(editingGoal.title);
      setTargetAmount(String(editingGoal.targetAmount));
      setCurrentAmount(String(editingGoal.currentAmount));
      setDeadline(editingGoal.deadline);
      setCategory(editingGoal.category);
    } else {
      setTitle('');
      setTargetAmount('');
      setCurrentAmount('0');
      setDeadline('2027-06-30');
      setCategory('Savings');
    }
  }, [isOpen, editingGoal]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(targetAmount);
    const current = Number(currentAmount || 0);
    if (!title.trim() || title.trim().length > 100) {
      setError('Goal name must be between 1 and 100 characters.');
      return;
    }
    if (!target || Number.isNaN(target) || target <= 0 || target > 1000000000) {
      setError('Target amount must be between 1 and 1,000,000,000.');
      return;
    }
    if (Number.isNaN(current) || current < 0 || current > 1000000000) {
      setError('Saved amount must be between 0 and 1,000,000,000.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline)) {
      setError('Please select a valid target date.');
      return;
    }

    onSave(
      {
        title: title.trim(),
        targetAmount: Math.round(target),
        currentAmount: Math.round(current),
        deadline,
        category: category.trim() || 'Savings',
      },
      editingGoal?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 sm:bg-black/45 sm:backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="goal-modal-title"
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
          <h2
            id="goal-modal-title"
            className="font-display text-base sm:text-lg font-bold text-[#181C19] dark:text-[#EDF2EE]"
          >
            {editingGoal ? 'Edit Savings Goal' : 'Set Financial Goal'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-[#6B756D] hover:bg-[#F2F5F2] dark:hover:bg-[#1F2722] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-3.5 sm:space-y-4 max-h-[85vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl bg-[#FDF2F2] dark:bg-[#2F1A1D] text-xs font-medium text-[#DC2626] dark:text-[#F87171]">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="goal-title"
              className="block text-xs font-semibold text-[#4D574F] dark:text-[#A3B0A7] mb-1.5"
            >
              Goal Name *
            </label>
            <input
              id="goal-title"
              type="text"
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Emergency Fund, New Laptop"
              className="w-full h-11 sm:h-10 px-3.5 rounded-xl bg-[#FAFBF9] dark:bg-[#1B231E] border border-[#E2E6E0] dark:border-[#2A342D] text-base sm:text-sm text-[#181C19] dark:text-[#EDF2EE] focus:outline-none focus:border-[#144E2D]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="goal-target"
                className="block text-xs font-semibold text-[#4D574F] dark:text-[#A3B0A7] mb-1.5"
              >
                Target Amount *
              </label>
              <input
                id="goal-target"
                type="number"
                inputMode="numeric"
                min="1"
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                placeholder="50000"
                className="w-full h-11 sm:h-10 px-3.5 rounded-xl bg-[#FAFBF9] dark:bg-[#1B231E] border border-[#E2E6E0] dark:border-[#2A342D] text-base sm:text-sm text-[#181C19] dark:text-[#EDF2EE] tabular-nums focus:outline-none focus:border-[#144E2D]"
              />
            </div>
            <div>
              <label
                htmlFor="goal-current"
                className="block text-xs font-semibold text-[#4D574F] dark:text-[#A3B0A7] mb-1.5"
              >
                Saved So Far
              </label>
              <input
                id="goal-current"
                type="number"
                inputMode="numeric"
                min="0"
                value={currentAmount}
                onChange={(e) => setCurrentAmount(e.target.value)}
                placeholder="0"
                className="w-full h-11 sm:h-10 px-3.5 rounded-xl bg-[#FAFBF9] dark:bg-[#1B231E] border border-[#E2E6E0] dark:border-[#2A342D] text-base sm:text-sm text-[#181C19] dark:text-[#EDF2EE] tabular-nums focus:outline-none focus:border-[#144E2D]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="goal-category"
                className="block text-xs font-semibold text-[#4D574F] dark:text-[#A3B0A7] mb-1.5"
              >
                Label
              </label>
              <input
                id="goal-category"
                type="text"
                maxLength={40}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Travel, Safety Net..."
                className="w-full h-11 sm:h-10 px-3.5 rounded-xl bg-[#FAFBF9] dark:bg-[#1B231E] border border-[#E2E6E0] dark:border-[#2A342D] text-base sm:text-sm text-[#181C19] dark:text-[#EDF2EE] focus:outline-none focus:border-[#144E2D]"
              />
            </div>
            <div>
              <label
                htmlFor="goal-deadline"
                className="block text-xs font-semibold text-[#4D574F] dark:text-[#A3B0A7] mb-1.5"
              >
                Target Date
              </label>
              <input
                id="goal-deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full h-11 sm:h-10 px-3 rounded-xl bg-[#FAFBF9] dark:bg-[#1B231E] border border-[#E2E6E0] dark:border-[#2A342D] text-base sm:text-sm text-[#181C19] dark:text-[#EDF2EE] focus:outline-none focus:border-[#144E2D]"
              />
            </div>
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
              {editingGoal ? 'Update Goal' : 'Create Goal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
});

GoalModal.displayName = 'GoalModal';
