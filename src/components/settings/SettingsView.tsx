import React, { useEffect, useState } from 'react';
import {
  Bell,
  ChevronRight,
  Cloud,
  Info,
  LogOut,
  Palette,
  ShieldCheck,
  User,
} from 'lucide-react';
import { AppSettings } from '../../types/finance';
import { formatCurrency } from '../../utils/finance';
import {
  AboutSpendlyPage,
  AppearanceCurrencyPage,
  CloudDataPage,
  NotificationsPage,
  PrivacySecurityPage,
  ProfileBudgetPage,
} from './SettingsSubpages';

export type SettingsSection =
  | 'profile'
  | 'appearance'
  | 'cloud'
  | 'notifications'
  | 'privacy'
  | 'about';

interface SettingsViewProps {
  settings: AppSettings;
  userUid: string;
  userEmail?: string | null;
  userPhotoUrl?: string | null;
  hasPasswordProvider: boolean;
  hasGoogleProvider: boolean;
  discreetMode: boolean;
  currentMonthExpenses?: number;
  transactionCount: number;
  initialSection?: SettingsSection | null;
  activeSection?: SettingsSection | null;
  onSelectSection?: (section: SettingsSection) => void;
  onBackSection?: () => void;
  onUpdateSettings: (next: AppSettings) => void;
  onToggleDiscreetMode: (next?: boolean) => void;
  onExportCSV: () => void;
  onClearAllData: () => Promise<void>;
  onDeleteAccount: (reauthPassword?: string) => Promise<void>;
  onSignOut: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  userUid,
  userEmail,
  userPhotoUrl,
  hasPasswordProvider,
  hasGoogleProvider,
  discreetMode,
  currentMonthExpenses = 0,
  transactionCount,
  initialSection = null,
  activeSection: controlledSection,
  onSelectSection,
  onBackSection,
  onUpdateSettings,
  onToggleDiscreetMode,
  onExportCSV,
  onClearAllData,
  onDeleteAccount,
  onSignOut,
}) => {
  const [internalSection, setInternalSection] = useState<SettingsSection | null>(initialSection);

  useEffect(() => {
    setInternalSection(initialSection);
  }, [initialSection]);

  const isControlled = controlledSection !== undefined;
  const activeSection = isControlled ? controlledSection : internalSection;

  const openSection = (section: SettingsSection) => {
    if (onSelectSection) {
      onSelectSection(section);
    } else {
      setInternalSection(section);
    }
  };

  const handleBack = () => {
    if (onBackSection) {
      onBackSection();
    } else {
      setInternalSection(null);
    }
  };

  if (activeSection === 'profile') {
    return (
      <div className="max-w-2xl">
        <ProfileBudgetPage
          settings={settings}
          userEmail={userEmail}
          userPhotoUrl={userPhotoUrl}
          currentMonthExpenses={currentMonthExpenses}
          onUpdateSettings={onUpdateSettings}
          onBack={handleBack}
        />
      </div>
    );
  }

  if (activeSection === 'appearance') {
    return (
      <div className="max-w-2xl">
        <AppearanceCurrencyPage
          settings={settings}
          onUpdateSettings={onUpdateSettings}
          onBack={handleBack}
        />
      </div>
    );
  }

  if (activeSection === 'cloud') {
    return (
      <div className="max-w-2xl">
        <CloudDataPage
          userEmail={userEmail}
          transactionCount={transactionCount}
          hasPasswordProvider={hasPasswordProvider}
          hasGoogleProvider={hasGoogleProvider}
          onExportCSV={onExportCSV}
          onClearAllData={onClearAllData}
          onDeleteAccount={onDeleteAccount}
          onSignOut={onSignOut}
          onBack={handleBack}
        />
      </div>
    );
  }

  if (activeSection === 'notifications') {
    return (
      <div className="max-w-2xl">
        <NotificationsPage onBack={handleBack} />
      </div>
    );
  }

  if (activeSection === 'privacy') {
    return (
      <div className="max-w-2xl">
        <PrivacySecurityPage
          userUid={userUid}
          userEmail={userEmail}
          discreetMode={discreetMode}
          onToggleDiscreetMode={onToggleDiscreetMode}
          onBack={handleBack}
        />
      </div>
    );
  }

  if (activeSection === 'about') {
    return (
      <div className="max-w-2xl">
        <AboutSpendlyPage
          userEmail={userEmail}
          userName={settings.userName}
          onBack={handleBack}
        />
      </div>
    );
  }

  const navRows: {
    id: Exclude<SettingsSection, 'profile'>;
    title: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'appearance',
      title: 'Appearance & Currency',
      icon: Palette,
    },
    {
      id: 'cloud',
      title: 'Cloud Data & Account',
      icon: Cloud,
    },
    {
      id: 'notifications',
      title: 'Notifications & Reminders',
      icon: Bell,
    },
    {
      id: 'privacy',
      title: 'Privacy & Security',
      icon: ShieldCheck,
    },
    {
      id: 'about',
      title: 'About Spendly',
      icon: Info,
    },
  ];

  const budgetSummary =
    settings.monthlyBudget > 0
      ? `${settings.userName} · ${formatCurrency(settings.monthlyBudget, settings.currency)} / month`
      : `${settings.userName} · No monthly budget set`;

  return (
    <div className="space-y-4 sm:space-y-5 max-w-2xl">
      <div>
        <h1 className="font-display text-[22px] sm:text-[26px] font-bold tracking-tight text-[#181C19] dark:text-[#EDF2EE] leading-tight">
          Settings
        </h1>
        <p className="text-xs sm:text-sm text-[#647067] dark:text-[#96A399] mt-0.5 sm:mt-1 leading-snug">
          <span className="sm:hidden">Workspace &amp; account preferences.</span>
          <span className="hidden sm:inline">
            Personalize your workspace, currency, appearance, and cloud data backup.
          </span>
        </p>
      </div>

      {/* Primary Section: Profile & Monthly Budget */}
      <button
        type="button"
        onClick={() => openSection('profile')}
        className="w-full text-left flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl bg-[#EAF4EC] hover:bg-[#E1EFE4] dark:bg-[#14251B] dark:hover:bg-[#192E22] border border-[#D4E7D7] dark:border-[#21392B] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-full bg-[#D5E9D9] dark:bg-[#1D3B2A] flex items-center justify-center shrink-0">
            <User className="w-[18px] h-[18px] text-[#144E2D] dark:text-[#6EE7B7]" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-[14.5px] sm:text-[15px] font-bold text-[#181C19] dark:text-[#EDF2EE] truncate">
              Profile &amp; Monthly Budget
            </p>
            <p className="text-xs text-[#4C5C50] dark:text-[#96A399] mt-0.5 tabular-nums truncate">
              {budgetSummary}
            </p>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-[#4C5C50] dark:text-[#96A399] shrink-0" />
      </button>

      {/* Compact Navigation Rows */}
      <div className="bg-white dark:bg-[#141A16] rounded-2xl border border-[#EAECE8] dark:border-[#232B25] divide-y divide-[#EAECE8] dark:divide-[#222924] overflow-hidden">
        {navRows.map((row) => {
          const Icon = row.icon;
          return (
            <button
              key={row.id}
              type="button"
              onClick={() => openSection(row.id)}
              className="w-full text-left flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-[#F7F9F6] dark:hover:bg-[#1A221D] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-9 h-9 rounded-full bg-[#EEF5EF] dark:bg-[#1A2A20] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-[#144E2D] dark:text-[#6EE7B7]" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-[14px] sm:text-[14.5px] font-semibold text-[#181C19] dark:text-[#EDF2EE] truncate">
                    {row.title}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#7D877F] dark:text-[#6E7A71] shrink-0" />
            </button>
          );
        })}
      </div>

      {/* Sign Out */}
      <button
        type="button"
        onClick={onSignOut}
        className="w-full text-left flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl bg-[#FDF5F5] hover:bg-[#FBEAEA] dark:bg-[#231517] dark:hover:bg-[#2C1A1C] border border-[#F3D9DB] dark:border-[#3D2024] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-9 h-9 rounded-full bg-[#FBE4E6] dark:bg-[#381C20] flex items-center justify-center shrink-0">
            <LogOut className="w-4 h-4 text-[#DC2626] dark:text-[#F87171]" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-[14px] sm:text-[14.5px] font-semibold text-[#DC2626] dark:text-[#F87171]">
              Sign Out
            </p>
            <p className="text-xs text-[#8C5256] dark:text-[#C58C90] mt-0.5">
              Sign out from your account
            </p>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-[#DC2626]/70 dark:text-[#F87171]/70 shrink-0" />
      </button>
    </div>
  );
};
