import React from 'react';
import { Download, MinusCircle, PlusCircle, Target } from 'lucide-react';

interface QuickActionsProps {
  onAddExpense: () => void;
  onAddIncome: () => void;
  onSetGoal: () => void;
  onExportData: () => void;
}

export const QuickActions: React.FC<QuickActionsProps> = React.memo(({
  onAddExpense,
  onAddIncome,
  onSetGoal,
  onExportData,
}) => {
  const actions = [
    {
      id: 'add-expense',
      label: 'Add Expense',
      Icon: MinusCircle,
      onClick: onAddExpense,
    },
    {
      id: 'add-income',
      label: 'Add Income',
      Icon: PlusCircle,
      onClick: onAddIncome,
    },
    {
      id: 'set-goal',
      label: 'Set Goal',
      Icon: Target,
      onClick: onSetGoal,
    },
    {
      id: 'export-data',
      label: 'Export Data',
      Icon: Download,
      onClick: onExportData,
    },
  ];

  return (
    <section
      aria-label="Quick Actions"
      className="lg:bg-white lg:dark:bg-[#141A16] lg:rounded-2xl lg:border lg:border-[#EAECE8] lg:dark:border-[#232B25] lg:p-6"
    >
      <h2 className="font-display text-[15px] sm:text-[17px] font-bold text-[#181C19] dark:text-[#EDF2EE] mb-2.5 lg:mb-4">
        Quick Actions
      </h2>

      <div className="grid grid-cols-2 lg:grid-cols-1 gap-2 lg:gap-2.5">
        {actions.map(({ id, label, Icon, onClick }) => (
          <button
            key={id}
            type="button"
            onClick={onClick}
            className="w-full flex items-center gap-2.5 lg:gap-3 px-3.5 lg:px-4 min-h-[44px] py-2.5 lg:py-3 rounded-xl bg-[#EFF5F0] hover:bg-[#E3EDE5] dark:bg-[#19251E] dark:hover:bg-[#213127] text-[#181C19] dark:text-[#EDF2EE] text-[13px] lg:text-[13.5px] font-medium transition-colors duration-150 cursor-pointer text-left"
          >
            <Icon className="w-[17px] h-[17px] lg:w-[18px] lg:h-[18px] text-[#144E2D] dark:text-[#6EE7B7] shrink-0" />
            <span className="whitespace-nowrap truncate">{label}</span>
          </button>
        ))}
      </div>
    </section>
  );
});

QuickActions.displayName = 'QuickActions';
