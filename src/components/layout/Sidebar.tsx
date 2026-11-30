import React, { useState } from 'react';
import {
  ArrowLeftRight,
  BarChart2,
  FileText,
  Home,
  LayoutGrid,
  MoreHorizontal,
  Settings,
  Target,
  Wallet,
  ArrowRight,
  X,
} from 'lucide-react';
import { CurrencyCode, NavTab } from '../../types/finance';
import { useDiscreetMode } from '../../utils/discreetContext';
import { formatCurrency } from '../../utils/finance';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenBudgetModal: () => void;
  monthlyBudget: number;
  currency: CurrencyCode;
}

const NAV_ITEMS: { id: NavTab; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', Icon: LayoutGrid },
  { id: 'transactions', label: 'Transactions', Icon: ArrowLeftRight },
  { id: 'analytics', label: 'Analytics', Icon: BarChart2 },
  { id: 'goals', label: 'Goals', Icon: Target },
  { id: 'reports', label: 'Reports', Icon: FileText },
  { id: 'settings', label: 'Settings', Icon: Settings },
];

export function SpendlyLogo({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 sm:gap-2.5 ${className}`}>
      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-[10px] sm:rounded-xl bg-[#144E2D] flex items-center justify-center shrink-0 shadow-xs">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="sm:w-5 sm:h-5"
        >
          <path
            d="M19.5 4.5C12.5 4.5 6.5 8.5 5.5 16.5C5.5 16.5 9.5 19.5 15 17.5C19.5 15.8 20.5 10.2 19.5 4.5Z"
            fill="#FFFFFF"
          />
          <path
            d="M5.5 19.5C8 15 11.5 11.5 16.5 8.5"
            stroke="#144E2D"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </div>
      <span className="font-display text-[19px] sm:text-[22px] font-bold tracking-tight text-[#181C19] dark:text-[#EDF2EE] whitespace-nowrap">
        Spendly
      </span>
    </div>
  );
}

export const Sidebar: React.FC<SidebarProps> = React.memo(({
  activeTab,
  onSelectTab,
  onOpenBudgetModal,
  monthlyBudget,
  currency,
}) => {
  useDiscreetMode();
  const [moreOpen, setMoreOpen] = useState(false);

  const mobilePrimaryTabs: NavTab[] = ['dashboard', 'transactions', 'analytics', 'goals'];
  const isMoreActive = activeTab === 'reports' || activeTab === 'settings';

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[232px] lg:shrink-0 bg-[#FCFCFB] dark:bg-[#121714] border-r border-[#EAECE8] dark:border-[#222924] min-h-screen sticky top-0 h-screen justify-between px-4 py-6 select-none no-print">
        <div>
          <div className="px-2 mb-7">
            <button
              type="button"
              onClick={() => onSelectTab('dashboard')}
              className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#144E2D] rounded-xl cursor-pointer"
            >
              <SpendlyLogo />
            </button>
          </div>

          <nav aria-label="Primary Navigation" className="space-y-1">
            {NAV_ITEMS.map(({ id, label, Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectTab(id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[14px] transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#E7F1E9] dark:bg-[#1A3323] text-[#144E2D] dark:text-[#6EE7B7] font-semibold'
                      : 'text-[#353C37] dark:text-[#9CA89F] hover:bg-[#F2F5F2] dark:hover:bg-[#1A211D] hover:text-[#181C19] dark:hover:text-[#EDF2EE] font-medium'
                  }`}
                >
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 ${
                      isActive
                        ? 'text-[#144E2D] dark:text-[#6EE7B7]'
                        : 'text-[#4A534D] dark:text-[#8E9B92]'
                    }`}
                  />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-4">
          {/* Monthly Budget Prompt Card */}
          <div className="relative overflow-hidden rounded-2xl bg-[#E9F2EA] dark:bg-[#17281E] p-4 border border-[#DCE8DD] dark:border-[#233B2C]">
            {/* Subtle organic background shapes */}
            <div
              className="absolute -right-4 -top-4 w-20 h-20 rounded-full bg-[#DCE9DD]/70 dark:bg-[#233E2D]/40 pointer-events-none"
              aria-hidden="true"
            />
            <div
              className="absolute -left-3 bottom-6 w-14 h-14 rounded-full bg-[#DCE9DD]/50 dark:bg-[#233E2D]/30 pointer-events-none"
              aria-hidden="true"
            />

            <div className="relative z-10">
              <div className="w-9 h-9 rounded-xl bg-[#D7E8D9] dark:bg-[#203B2A] flex items-center justify-center mb-3">
                <Wallet className="w-[18px] h-[18px] text-[#144E2D] dark:text-[#6EE7B7]" />
              </div>

              <p className="text-[14px] leading-snug font-semibold text-[#181C19] dark:text-[#EDF2EE] mb-1">
                Set a monthly budget and stay on track!
              </p>
              {monthlyBudget > 0 && (
                <p className="text-[12px] text-[#4C5C50] dark:text-[#9AB0A1] mb-3 tabular-nums">
                  Current limit: {formatCurrency(monthlyBudget, currency)}
                </p>
              )}
              {monthlyBudget === 0 && <div className="mb-3" />}

              <button
                type="button"
                onClick={onOpenBudgetModal}
                className="w-full py-2.5 px-3 rounded-xl bg-[#144E2D] hover:bg-[#0E3A21] dark:bg-[#1E6B3F] dark:hover:bg-[#185733] text-white text-[13px] font-semibold flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer whitespace-nowrap"
              >
                <span>Set Budget</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-[#E8EBE7] dark:border-[#222924] px-1">
            <p className="text-[12px] text-[#727C74] dark:text-[#78857B]">
              © 2026 Spendly
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white dark:bg-[#121714] border-t border-[#EAECE8] dark:border-[#222924] grid grid-cols-5 h-[58px] px-1 pb-[env(safe-area-inset-bottom)] no-print"
      >
        {NAV_ITEMS.filter((i) => mobilePrimaryTabs.includes(i.id)).map(
          ({ id, label, Icon }) => {
            const isActive = activeTab === id && !moreOpen;
            const MobileIcon = id === 'dashboard' ? Home : Icon;
            const mobileLabel = id === 'dashboard' ? 'Home' : label;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  onSelectTab(id);
                  setMoreOpen(false);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-1 min-h-[44px] px-1 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#144E2D] dark:text-[#6EE7B7] font-semibold'
                    : 'text-[#626C64] dark:text-[#8E9B92] font-medium'
                }`}
              >
                <MobileIcon className="w-[19px] h-[19px] shrink-0" />
                <span className="text-[10.5px] leading-none tracking-tight truncate max-w-full">
                  {mobileLabel}
                </span>
                {isActive && (
                  <span
                    className="absolute bottom-0.5 w-10 h-[2.5px] rounded-full bg-[#144E2D] dark:bg-[#6EE7B7]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          }
        )}
        <button
          type="button"
          onClick={() => setMoreOpen((prev) => !prev)}
          aria-expanded={moreOpen}
          className={`relative flex flex-col items-center justify-center gap-1 min-h-[44px] px-1 transition-colors cursor-pointer ${
            isMoreActive || moreOpen
              ? 'text-[#144E2D] dark:text-[#6EE7B7] font-semibold'
              : 'text-[#626C64] dark:text-[#8E9B92] font-medium'
          }`}
        >
          <MoreHorizontal className="w-[19px] h-[19px] shrink-0" />
          <span className="text-[10.5px] leading-none tracking-tight">More</span>
          {(isMoreActive || moreOpen) && (
            <span
              className="absolute bottom-0.5 w-10 h-[2.5px] rounded-full bg-[#144E2D] dark:bg-[#6EE7B7]"
              aria-hidden="true"
            />
          )}
        </button>
      </nav>

      {/* Mobile "More" Sheet */}
      {moreOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/45 flex items-end no-print animate-modal-backdrop"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full bg-white dark:bg-[#151B17] rounded-t-2xl px-4 pt-2.5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] border-t border-[#EAECE8] dark:border-[#262E28]"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="w-9 h-1 rounded-full bg-[#DCE1DA] dark:bg-[#2F3A32] mx-auto mb-3"
              aria-hidden="true"
            />
            <div className="flex items-center justify-between mb-2 px-1">
              <span className="font-display font-semibold text-[15px] text-[#181C19] dark:text-[#EDF2EE]">
                More
              </span>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-[#5B645D] hover:bg-[#F2F5F2] dark:hover:bg-[#1F2722]"
                aria-label="Close menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="divide-y divide-[#F0F2EF] dark:divide-[#1F2722]">
              <button
                type="button"
                onClick={() => {
                  onSelectTab('reports');
                  setMoreOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-2 py-3.5 text-sm font-medium min-h-[48px] ${
                  activeTab === 'reports'
                    ? 'text-[#144E2D] dark:text-[#6EE7B7] font-semibold'
                    : 'text-[#2D332F] dark:text-[#D5DFD8]'
                }`}
              >
                <FileText className="w-[18px] h-[18px] shrink-0" />
                <span>Financial Reports & CSV</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectTab('settings');
                  setMoreOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-2 py-3.5 text-sm font-medium min-h-[48px] ${
                  activeTab === 'settings'
                    ? 'text-[#144E2D] dark:text-[#6EE7B7] font-semibold'
                    : 'text-[#2D332F] dark:text-[#D5DFD8]'
                }`}
              >
                <Settings className="w-[18px] h-[18px] shrink-0" />
                <span>Settings & Preferences</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setMoreOpen(false);
                onOpenBudgetModal();
              }}
              className="w-full flex items-center justify-between px-4 h-12 rounded-xl bg-[#144E2D] hover:bg-[#0E3A21] text-white text-sm font-semibold mt-3 cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <Wallet className="w-4 h-4" />
                Set Monthly Budget
              </span>
              <span className="tabular-nums text-xs opacity-90">
                {monthlyBudget > 0 ? formatCurrency(monthlyBudget, currency) : 'Not set'}
              </span>
            </button>
          </div>
        </div>
      )}
    </>
  );
});

Sidebar.displayName = 'Sidebar';
