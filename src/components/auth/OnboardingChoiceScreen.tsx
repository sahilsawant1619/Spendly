import React from 'react';
import { ArrowRight, BarChart3, Loader2, Wallet } from 'lucide-react';
import { SpendlyLogo } from '../layout/Sidebar';

interface OnboardingChoiceScreenProps {
  userName: string;
  loadingSample: boolean;
  onStartFresh: () => void;
  onTrySampleData: () => void;
}

export const OnboardingChoiceScreen: React.FC<OnboardingChoiceScreenProps> = ({
  userName,
  loadingSample,
  onStartFresh,
  onTrySampleData,
}) => {
  return (
    <div className="min-h-screen bg-[#F8F9F7] dark:bg-[#0E1210] text-[#181C19] dark:text-[#EDF2EE] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md bg-white dark:bg-[#141A16] rounded-2xl border border-[#EAECE8] dark:border-[#232B25] p-6 sm:p-7 shadow-xs space-y-6">
        {/* Brand + Welcome */}
        <div className="space-y-3">
          <SpendlyLogo />
          <div>
            <h1 className="font-display text-[22px] sm:text-[24px] font-bold tracking-tight text-[#181C19] dark:text-[#EDF2EE] leading-tight">
              Welcome, {userName}!
            </h1>
            <p className="text-[13px] sm:text-sm text-[#647067] dark:text-[#96A399] mt-1 leading-relaxed">
              Choose how you&apos;d like to set up your Spendly account.
            </p>
          </div>
        </div>

        {/* Setup Options */}
        <div className="space-y-3">
          {/* Option 1: Start Fresh (Primary) */}
          <button
            type="button"
            disabled={loadingSample}
            onClick={onStartFresh}
            className="w-full text-left flex items-center justify-between gap-3.5 p-4 rounded-2xl bg-[#EAF4EC] hover:bg-[#DFEEE2] dark:bg-[#14251B] dark:hover:bg-[#192F22] border border-[#CDE3D2] dark:border-[#223C2C] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group"
          >
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#144E2D] dark:bg-[#1E6B3F] text-white flex items-center justify-center shrink-0 mt-0.5">
                <Wallet className="w-[18px] h-[18px]" />
              </div>
              <div className="min-w-0">
                <p className="font-display text-[15px] font-bold text-[#144E2D] dark:text-[#6EE7B7]">
                  Start Fresh
                </p>
                <p className="text-xs text-[#425548] dark:text-[#A3B8AA] mt-0.5 leading-relaxed">
                  Clean empty account with 0 transactions, 0 goals, and no preset budget.
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#144E2D] dark:text-[#6EE7B7] shrink-0 transition-transform group-hover:translate-x-0.5" />
          </button>

          {/* Option 2: Try with Sample Data */}
          <button
            type="button"
            disabled={loadingSample}
            onClick={onTrySampleData}
            className="w-full text-left flex items-center justify-between gap-3.5 p-4 rounded-2xl bg-[#F8FAF8] hover:bg-[#F1F4F1] dark:bg-[#19201B] dark:hover:bg-[#1F2822] border border-[#E5E8E3] dark:border-[#27312A] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed group"
          >
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#EAECE8] dark:bg-[#232D26] text-[#353C37] dark:text-[#C5D1C8] flex items-center justify-center shrink-0 mt-0.5">
                {loadingSample ? (
                  <Loader2 className="w-[18px] h-[18px] animate-spin text-[#144E2D] dark:text-[#6EE7B7]" />
                ) : (
                  <BarChart3 className="w-[18px] h-[18px]" />
                )}
              </div>
              <div className="min-w-0">
                <p className="font-display text-[15px] font-semibold text-[#181C19] dark:text-[#EDF2EE]">
                  {loadingSample ? 'Loading sample data...' : 'Try with Sample Data'}
                </p>
                <p className="text-xs text-[#647067] dark:text-[#96A399] mt-0.5 leading-relaxed">
                  Explore charts, budgets, and reports with pre-filled sample entries.
                </p>
              </div>
            </div>
            {!loadingSample && (
              <ArrowRight className="w-4 h-4 text-[#6B756D] dark:text-[#8E9B92] shrink-0 transition-transform group-hover:translate-x-0.5" />
            )}
          </button>
        </div>

        {/* Helpful Hint */}
        <p className="text-[11.5px] text-[#6B756D] dark:text-[#8E9B92] leading-relaxed border-t border-[#ECEEEB] dark:border-[#212923] pt-4">
          Trying sample data? You can clear everything and start fresh anytime in{' '}
          <span className="font-medium text-[#353C37] dark:text-[#C5D1C8]">
            Settings → Cloud Data &amp; Account
          </span>
          .
        </p>
      </div>
    </div>
  );
};
