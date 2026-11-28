import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart2,
  Bell,
  Check,
  Cloud,
  Copy,
  Download,
  Eye,
  EyeOff,
  LogOut,
  Mail,
  Moon,
  Pencil,
  Save,
  ShieldCheck,
  Sun,
  Trash2,
} from 'lucide-react';
import { AppSettings, CurrencyCode, ThemeMode } from '../../types/finance';
import { formatCurrency } from '../../utils/finance';
import {
  loadNotifPrefs,
  NotificationPrefs,
  saveNotifPrefs,
} from '../../utils/notifications';
import {
  loadPrivacyPrefs,
  PrivacyPrefs,
  savePrivacyPrefs,
} from '../../utils/privacy';
import { SpendlyLogo } from '../layout/Sidebar';

interface SubpageHeaderProps {
  title: string;
  onBack: () => void;
}

export const SettingsSubpageHeader: React.FC<SubpageHeaderProps> = ({ title, onBack }) => (
  <div className="flex items-center gap-2 pb-3 border-b border-[#EAECE8] dark:border-[#222924]">
    <button
      type="button"
      onClick={onBack}
      aria-label="Back to Settings"
      className="w-10 h-10 -ml-2 rounded-full flex items-center justify-center text-[#181C19] dark:text-[#EDF2EE] hover:bg-[#ECEFE9] dark:hover:bg-[#1E2621] transition-colors cursor-pointer shrink-0"
    >
      <ArrowLeft className="w-5 h-5" />
    </button>
    <h1 className="font-display text-[19px] sm:text-[22px] font-bold tracking-tight text-[#181C19] dark:text-[#EDF2EE] truncate">
      {title}
    </h1>
  </div>
);

function getCurrencySymbol(currency: CurrencyCode): string {
  switch (currency) {
    case 'USD':
      return '$';
    case 'EUR':
      return '€';
    case 'GBP':
      return '£';
    case 'INR':
    default:
      return '₹';
  }
}

/* 1. Profile & Monthly Budget */
interface ProfileBudgetPageProps {
  settings: AppSettings;
  userEmail?: string | null;
  userPhotoUrl?: string | null;
  currentMonthExpenses: number;
  onUpdateSettings: (next: AppSettings) => void;
  onBack: () => void;
}

export const ProfileBudgetPage: React.FC<ProfileBudgetPageProps> = ({
  settings,
  userEmail,
  userPhotoUrl,
  currentMonthExpenses,
  onUpdateSettings,
  onBack,
}) => {
  const [nameInput, setNameInput] = useState(settings.userName);
  const [isEditingName, setIsEditingName] = useState(false);
  const [budgetInput, setBudgetInput] = useState(String(settings.monthlyBudget));
  const [savedBanner, setSavedBanner] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setNameInput(settings.userName);
    setBudgetInput(String(settings.monthlyBudget));
  }, [settings.userName, settings.monthlyBudget]);

  useEffect(() => {
    setAvatarError(false);
  }, [userPhotoUrl]);

  useEffect(() => {
    if (isEditingName) {
      nameInputRef.current?.focus();
    }
  }, [isEditingName]);

  const initial = (nameInput.trim()[0] || settings.userName.trim()[0] || 'S').toUpperCase();
  const showPhoto = Boolean(userPhotoUrl && !avatarError);

  const previewBudget = Math.max(0, Math.round(Number(budgetInput) || 0));
  const budgetPct =
    previewBudget > 0 ? Math.min(100, Math.round((currentMonthExpenses / previewBudget) * 100)) : 0;
  const isOverBudget = previewBudget > 0 && currentMonthExpenses > previewBudget;

  const handleSaveName = () => {
    const cleanedName = nameInput.trim() || 'User';
    setNameInput(cleanedName);
    onUpdateSettings({
      ...settings,
      userName: cleanedName,
    });
    setIsEditingName(false);
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2500);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = nameInput.trim() || 'User';
    onUpdateSettings({
      ...settings,
      userName: cleanedName,
      monthlyBudget: previewBudget,
    });
    setIsEditingName(false);
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2500);
  };

  return (
    <div className="space-y-5">
      <SettingsSubpageHeader title="Profile & Monthly Budget" onBack={onBack} />

      {/* Identity Banner */}
      <div className="rounded-2xl bg-[#EAF4EC] dark:bg-[#14251B] border border-[#D4E7D7] dark:border-[#21392B] p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            {showPhoto ? (
              <img
                src={userPhotoUrl!}
                alt={settings.userName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover border border-[#C5DEC9] dark:border-[#2B4736] shrink-0"
              />
            ) : (
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#144E2D] dark:bg-[#1E6B3F] text-white font-display font-bold text-lg sm:text-xl flex items-center justify-center shrink-0">
                {initial}
              </div>
            )}
            <div className="min-w-0">
              <p className="font-display text-[15px] sm:text-base font-bold text-[#181C19] dark:text-[#EDF2EE] truncate">
                {settings.userName}
              </p>
              {userEmail && (
                <p className="text-xs text-[#4C5C50] dark:text-[#96A399] truncate mt-0.5">
                  {userEmail}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (isEditingName) {
                setNameInput(settings.userName);
                setIsEditingName(false);
              } else {
                setNameInput(settings.userName);
                setIsEditingName(true);
              }
            }}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-white/85 dark:bg-[#1D3225] border border-[#C9DEC9] dark:border-[#2A4635] text-xs font-semibold text-[#144E2D] dark:text-[#EDF2EE] hover:bg-white dark:hover:bg-[#233E2D] transition-colors cursor-pointer shrink-0"
          >
            {isEditingName ? (
              <span>Cancel</span>
            ) : (
              <>
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit</span>
              </>
            )}
          </button>
        </div>

        {isEditingName && (
          <div className="pt-3 border-t border-[#D4E7D7] dark:border-[#21392B]">
            <label
              htmlFor="settings-name"
              className="block text-xs font-semibold text-[#3A4D3E] dark:text-[#A3B0A7] mb-1.5"
            >
              Edit Name
            </label>
            <div className="flex items-center gap-2">
              <input
                ref={nameInputRef}
                id="settings-name"
                type="text"
                maxLength={60}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSaveName();
                  }
                }}
                placeholder="Enter your name"
                className="flex-1 min-w-0 h-10 px-3.5 rounded-xl bg-white dark:bg-[#141A16] border border-[#C9DEC9] dark:border-[#2A4635] text-base sm:text-sm text-[#181C19] dark:text-[#EDF2EE] focus:outline-none focus:border-[#144E2D] dark:focus:border-[#4ADE80]"
              />
              <button
                type="button"
                onClick={handleSaveName}
                className="h-10 px-4 rounded-xl bg-[#144E2D] hover:bg-[#0E3A21] dark:bg-[#1E6B3F] dark:hover:bg-[#185733] text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
              >
                Save
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Form */}
      <form onSubmit={handleSave} className="space-y-4">

        <div>
          <label
            htmlFor="settings-budget"
            className="block text-xs font-semibold text-[#4D574F] dark:text-[#A3B0A7] mb-1.5"
          >
            Monthly Budget Limit
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#647067] dark:text-[#96A399] pointer-events-none">
              {getCurrencySymbol(settings.currency)}
            </span>
            <input
              id="settings-budget"
              type="number"
              min="0"
              inputMode="numeric"
              value={budgetInput}
              onChange={(e) => setBudgetInput(e.target.value)}
              className="w-full h-11 pl-8 pr-3.5 rounded-xl bg-white dark:bg-[#141A16] border border-[#E2E6E0] dark:border-[#2A342D] text-base sm:text-sm text-[#181C19] dark:text-[#EDF2EE] tabular-nums focus:outline-none focus:border-[#144E2D] dark:focus:border-[#4ADE80]"
            />
          </div>
        </div>

        {/* Live Budget Progress */}
        <div className="rounded-2xl bg-white dark:bg-[#141A16] border border-[#EAECE8] dark:border-[#232B25] p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-[#E7F1E9] dark:bg-[#1A3323] flex items-center justify-center shrink-0">
                <BarChart2 className="w-3.5 h-3.5 text-[#144E2D] dark:text-[#6EE7B7]" />
              </div>
              <span className="font-display text-sm font-bold text-[#181C19] dark:text-[#EDF2EE]">
                Budget Progress
              </span>
            </div>
            <span className="text-xs font-medium text-[#647067] dark:text-[#96A399]">
              This Month
            </span>
          </div>

          <div className="h-2 rounded-full bg-[#ECEEEB] dark:bg-[#1E2621] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                isOverBudget ? 'bg-[#DC2626]' : 'bg-[#144E2D] dark:bg-[#34D399]'
              }`}
              style={{ width: `${budgetPct}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
            <span className="text-[#4D574F] dark:text-[#A3B0A7]">
              {previewBudget > 0
                ? `${formatCurrency(currentMonthExpenses, settings.currency)} spent of ${formatCurrency(previewBudget, settings.currency)}`
                : `${formatCurrency(currentMonthExpenses, settings.currency)} spent · No limit set`}
            </span>
            <span
              className={`font-semibold ${
                isOverBudget
                  ? 'text-[#DC2626] dark:text-[#F87171]'
                  : 'text-[#144E2D] dark:text-[#6EE7B7]'
              }`}
            >
              {previewBudget > 0 ? `${budgetPct}%` : '—'}
            </span>
          </div>
        </div>

        <div className="flex flex-col items-center space-y-2 pt-1">
          <button
            type="submit"
            className="h-9 sm:h-10 px-5 rounded-xl bg-[#144e19] hover:bg-[#0F3C13] text-white text-xs sm:text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Changes</span>
          </button>
          {savedBanner && (
            <p className="text-center text-xs font-medium text-[#15803D] dark:text-[#4ADE80]">
              Profile and monthly budget saved.
            </p>
          )}
        </div>
      </form>
    </div>
  );
};

/* 2. Appearance & Currency */
interface AppearancePageProps {
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  onBack: () => void;
}

interface RegionalPrefs {
  weekStart: 'monday' | 'sunday';
  dateFormat: 'dmy' | 'mdy' | 'ymd';
}

const REGIONAL_STORAGE_KEY = 'spendly_regional_prefs';

function loadRegionalPrefs(): RegionalPrefs {
  try {
    const raw = localStorage.getItem(REGIONAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<RegionalPrefs>;
      return {
        weekStart: parsed.weekStart === 'sunday' ? 'sunday' : 'monday',
        dateFormat:
          parsed.dateFormat === 'mdy' || parsed.dateFormat === 'ymd' ? parsed.dateFormat : 'dmy',
      };
    }
  } catch {
    // Ignore storage errors
  }
  return { weekStart: 'monday', dateFormat: 'dmy' };
}

export const AppearanceCurrencyPage: React.FC<AppearancePageProps> = ({
  settings,
  onUpdateSettings,
  onBack,
}) => {
  const [regional, setRegional] = useState<RegionalPrefs>(() => loadRegionalPrefs());
  const [savedNotice, setSavedNotice] = useState(false);

  const updateRegional = (next: RegionalPrefs) => {
    setRegional(next);
    try {
      localStorage.setItem(REGIONAL_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="space-y-5">
      <SettingsSubpageHeader title="Appearance & Currency" onBack={onBack} />

      <div className="divide-y divide-[#EAECE8] dark:divide-[#222924] border-y border-[#EAECE8] dark:border-[#222924]">
        {/* Theme Mode */}
        <div className="py-4 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#181C19] dark:text-[#EDF2EE]">Theme Mode</p>
            <p className="text-xs text-[#647067] dark:text-[#96A399] mt-0.5">
              Light or dark theme.
            </p>
          </div>

          <div className="inline-flex p-1 rounded-xl bg-[#ECEFE9] dark:bg-[#19211C] border border-[#E2E6E0] dark:border-[#27312A] shrink-0">
            {(['light', 'dark'] as ThemeMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onUpdateSettings({ ...settings, theme: mode })}
                className={`inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                  settings.theme === mode
                    ? 'bg-[#144E2D] dark:bg-[#1E6B3F] text-white'
                    : 'text-[#4D574F] dark:text-[#A3B0A7] hover:text-[#181C19] dark:hover:text-white'
                }`}
              >
                {mode === 'light' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                <span>{mode}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Display Currency */}
        <div className="py-4 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#181C19] dark:text-[#EDF2EE]">
              Display Currency
            </p>
            <p className="text-xs text-[#647067] dark:text-[#96A399] mt-0.5">
              Used for totals &amp; charts.
            </p>
          </div>

          <select
            aria-label="Currency"
            value={settings.currency}
            onChange={(e) =>
              onUpdateSettings({ ...settings, currency: e.target.value as CurrencyCode })
            }
            className="h-10 px-3 rounded-xl bg-white dark:bg-[#141A16] border border-[#E2E6E0] dark:border-[#2A342D] text-sm font-semibold text-[#181C19] dark:text-[#EDF2EE] shrink-0"
          >
            <option value="INR">INR (₹)</option>
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
            <option value="GBP">GBP (£)</option>
          </select>
        </div>

        {/* Week Start */}
        <div className="py-4 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#181C19] dark:text-[#EDF2EE]">
              Start of Week
            </p>
            <p className="text-xs text-[#647067] dark:text-[#96A399] mt-0.5">
              Weekly summary start day.
            </p>
          </div>

          <select
            aria-label="Start of Week"
            value={regional.weekStart}
            onChange={(e) =>
              updateRegional({ ...regional, weekStart: e.target.value as 'monday' | 'sunday' })
            }
            className="h-10 px-3 rounded-xl bg-white dark:bg-[#141A16] border border-[#E2E6E0] dark:border-[#2A342D] text-sm font-medium text-[#181C19] dark:text-[#EDF2EE] shrink-0"
          >
            <option value="monday">Monday</option>
            <option value="sunday">Sunday</option>
          </select>
        </div>

        {/* Date Format */}
        <div className="py-4 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#181C19] dark:text-[#EDF2EE]">
              Date Format
            </p>
            <p className="text-xs text-[#647067] dark:text-[#96A399] mt-0.5">
              Regional date display.
            </p>
          </div>

          <select
            aria-label="Date Format"
            value={regional.dateFormat}
            onChange={(e) =>
              updateRegional({
                ...regional,
                dateFormat: e.target.value as RegionalPrefs['dateFormat'],
              })
            }
            className="h-10 px-3 rounded-xl bg-white dark:bg-[#141A16] border border-[#E2E6E0] dark:border-[#2A342D] text-sm font-medium text-[#181C19] dark:text-[#EDF2EE] shrink-0"
          >
            <option value="dmy">26 Nov 2026</option>
            <option value="mdy">Nov 26, 2026</option>
            <option value="ymd">2026-11-26</option>
          </select>
        </div>
      </div>

      {savedNotice && (
        <p className="text-xs font-medium text-[#15803D] dark:text-[#4ADE80]">
          Regional preference updated.
        </p>
      )}
    </div>
  );
};

/* 3. Cloud Data & Account */
interface CloudDataPageProps {
  userEmail?: string | null;
  transactionCount: number;
  hasPasswordProvider: boolean;
  hasGoogleProvider: boolean;
  onExportCSV: () => void;
  onClearAllData: () => Promise<void>;
  onDeleteAccount: (reauthPassword?: string) => Promise<void>;
  onSignOut: () => void;
  onBack: () => void;
}

export const CloudDataPage: React.FC<CloudDataPageProps> = ({
  userEmail,
  hasPasswordProvider,
  hasGoogleProvider,
  onExportCSV,
  onClearAllData,
  onDeleteAccount,
  onSignOut,
  onBack,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [clearError, setClearError] = useState<string | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleConfirmClear = async () => {
    setClearing(true);
    setClearError(null);
    try {
      await onClearAllData();
      setConfirmClear(false);
    } catch (err) {
      setClearError(
        err instanceof Error ? err.message : 'Unable to clear cloud data right now. Please try again.'
      );
    } finally {
      setClearing(false);
    }
  };

  const handleConfirmDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleteError(null);

    if (deleteConfirmText.trim() !== 'DELETE') {
      setDeleteError('Please type DELETE in all caps to confirm permanent account deletion.');
      return;
    }

    if (hasPasswordProvider && !hasGoogleProvider && !deletePassword) {
      setDeleteError('Please enter your account password to verify your identity.');
      return;
    }

    setDeleting(true);
    try {
      await onDeleteAccount(deletePassword || undefined);
    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? err.message
          : 'Account deletion could not be completed. Please try again.'
      );
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <SettingsSubpageHeader title="Cloud Data & Account" onBack={onBack} />

      {/* Sync Summary */}
      <div className="flex items-start gap-3 p-4 rounded-2xl bg-[#EAF4EC] dark:bg-[#14251B] border border-[#D4E7D7] dark:border-[#21392B]">
        <div className="w-9 h-9 rounded-full bg-white/85 dark:bg-[#1E3829] flex items-center justify-center shrink-0 mt-0.5">
          <Cloud className="w-4 h-4 text-[#144E2D] dark:text-[#6EE7B7]" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#181C19] dark:text-[#EDF2EE]">
            Cloud Sync Active
          </p>
          <p className="text-xs text-[#4C5C50] dark:text-[#96A399] mt-0.5 break-words">
            All data synced automatically{userEmail ? ` for ${userEmail}` : ''}.
          </p>
        </div>
      </div>

      {/* Actions List */}
      <div className="divide-y divide-[#EAECE8] dark:divide-[#222924] border-y border-[#EAECE8] dark:border-[#222924]">
        <div className="py-4 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#181C19] dark:text-[#EDF2EE]">
              Export CSV Backup
            </p>
            <p className="text-xs text-[#647067] dark:text-[#96A399] mt-0.5">
              Download spreadsheet backup.
            </p>
          </div>
          <button
            type="button"
            onClick={onExportCSV}
            className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl bg-[#EFF5F0] hover:bg-[#E2EDE4] dark:bg-[#1A2A20] dark:hover:bg-[#23382B] text-[#144E2D] dark:text-[#6EE7B7] text-xs font-semibold cursor-pointer transition-colors shrink-0 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        </div>

        <div className="py-4 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#181C19] dark:text-[#EDF2EE]">
                Start Clean Account
              </p>
              <p className="text-xs text-[#647067] dark:text-[#96A399] mt-0.5">
                Clear all transactions, goals &amp; budget.
              </p>
            </div>

            {confirmClear ? (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={clearing}
                  onClick={() => void handleConfirmClear()}
                  className="h-10 px-3.5 rounded-xl bg-[#DC2626] text-white text-xs font-semibold cursor-pointer whitespace-nowrap disabled:opacity-60"
                >
                  {clearing ? 'Clearing...' : 'Confirm Clear'}
                </button>
                <button
                  type="button"
                  disabled={clearing}
                  onClick={() => {
                    setConfirmClear(false);
                    setClearError(null);
                  }}
                  className="h-10 px-3 rounded-xl border border-[#E2E6E0] dark:border-[#2A342D] text-xs font-medium text-[#353C37] dark:text-[#C5D1C8] cursor-pointer whitespace-nowrap disabled:opacity-60"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setClearError(null);
                  setConfirmClear(true);
                }}
                className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-[#F3D1D3] dark:border-[#462025] text-[11px] font-semibold text-[#DC2626] dark:text-[#F87171] hover:bg-[#FDF2F2] dark:hover:bg-[#2F1A1D] cursor-pointer transition-colors shrink-0 whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear All Data</span>
              </button>
            )}
          </div>

          {clearError && (
            <p className="text-xs text-[#DC2626] dark:text-[#F87171]">{clearError}</p>
          )}
        </div>

        <div className="py-4 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#181C19] dark:text-[#EDF2EE]">Account Session</p>
            <p className="text-xs text-[#647067] dark:text-[#96A399] mt-0.5 truncate">
              {userEmail || 'Active session'}
            </p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-[#E2E6E0] dark:border-[#2A342D] text-xs font-semibold text-[#181C19] dark:text-[#EDF2EE] hover:bg-[#F4F6F3] dark:hover:bg-[#1E2621] cursor-pointer transition-colors shrink-0 whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>

        {/* Permanent Delete Account */}
        <div className="py-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#DC2626] dark:text-[#F87171]">
                Delete Account
              </p>
              <p className="text-xs text-[#647067] dark:text-[#96A399] mt-0.5">
                Permanently remove your account and all financial data.
              </p>
            </div>
            <button
              type="button"
              disabled={deleting}
              onClick={() => {
                setDeleteOpen((prev) => !prev);
                setDeleteConfirmText('');
                setDeletePassword('');
                setDeleteError(null);
              }}
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-[#F3D1D3] dark:border-[#462025] text-[11px] font-semibold text-[#DC2626] dark:text-[#F87171] hover:bg-[#FDF2F2] dark:hover:bg-[#2F1A1D] cursor-pointer transition-colors shrink-0 whitespace-nowrap disabled:opacity-60"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{deleteOpen ? 'Close' : 'Delete Account'}</span>
            </button>
          </div>

          {deleteOpen && (
            <form
              onSubmit={(e) => void handleConfirmDeleteAccount(e)}
              className="p-4 rounded-2xl bg-[#FDF5F5] dark:bg-[#231517] border border-[#F3D1D3] dark:border-[#462025] space-y-3"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-[#DC2626] dark:text-[#F87171] shrink-0 mt-0.5" />
                <div className="text-xs text-[#7F1D1D] dark:text-[#FCA5A5] leading-relaxed space-y-1">
                  <p className="font-semibold">This action is permanent and cannot be undone.</p>
                  <p>
                    All your transactions, savings goals, profile preferences, and sign-in credentials
                    will be permanently erased. Export a CSV backup above if you want a copy.
                  </p>
                </div>
              </div>

              <div>
                <label
                  htmlFor="delete-account-confirm"
                  className="block text-xs font-semibold text-[#7F1D1D] dark:text-[#FCA5A5] mb-1"
                >
                  Type <span className="font-mono">DELETE</span> to confirm
                </label>
                <input
                  id="delete-account-confirm"
                  type="text"
                  autoComplete="off"
                  value={deleteConfirmText}
                  onChange={(e) => {
                    setDeleteConfirmText(e.target.value);
                    if (deleteError) setDeleteError(null);
                  }}
                  placeholder="DELETE"
                  className="w-full h-10 px-3 rounded-xl bg-white dark:bg-[#151B17] border border-[#EBC5C8] dark:border-[#4D262B] text-sm text-[#181C19] dark:text-[#EDF2EE] focus:outline-none focus:border-[#DC2626]"
                />
              </div>

              {hasPasswordProvider && (
                <div>
                  <label
                    htmlFor="delete-account-password"
                    className="block text-xs font-semibold text-[#7F1D1D] dark:text-[#FCA5A5] mb-1"
                  >
                    Confirm your password{hasGoogleProvider ? ' (or leave blank to verify with Google)' : ''}
                  </label>
                  <div className="relative">
                    <input
                      id="delete-account-password"
                      type={showDeletePassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={deletePassword}
                      onChange={(e) => {
                        setDeletePassword(e.target.value);
                        if (deleteError) setDeleteError(null);
                      }}
                      placeholder="Enter account password"
                      className="w-full h-10 pl-3 pr-10 rounded-xl bg-white dark:bg-[#151B17] border border-[#EBC5C8] dark:border-[#4D262B] text-sm text-[#181C19] dark:text-[#EDF2EE] focus:outline-none focus:border-[#DC2626]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowDeletePassword((prev) => !prev)}
                      aria-label={showDeletePassword ? 'Hide password' : 'Show password'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-lg text-[#7A847C] hover:text-[#181C19] dark:hover:text-white cursor-pointer"
                    >
                      {showDeletePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              {!hasPasswordProvider && hasGoogleProvider && (
                <p className="text-[11.5px] text-[#7F1D1D] dark:text-[#FCA5A5]">
                  You will be prompted to verify your Google account before deletion proceeds.
                </p>
              )}

              {deleteError && (
                <p className="text-xs font-medium text-[#DC2626] dark:text-[#F87171]">
                  {deleteError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => {
                    setDeleteOpen(false);
                    setDeleteConfirmText('');
                    setDeletePassword('');
                    setDeleteError(null);
                  }}
                  className="h-9 px-3.5 rounded-xl border border-[#E2E6E0] dark:border-[#3A282B] bg-white dark:bg-[#181F1A] text-xs font-semibold text-[#353C37] dark:text-[#C5D1C8] cursor-pointer disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={deleting || deleteConfirmText.trim() !== 'DELETE'}
                  className="h-9 px-4 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  {deleting ? 'Deleting account...' : 'Permanently Delete Account'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

/* 4. Notifications & Reminders */

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}

const ToggleSwitch: React.FC<ToggleSwitchProps> = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
      checked ? 'bg-[#144E2D] dark:bg-[#1E6B3F]' : 'bg-[#D5DBD4] dark:bg-[#2C352F]'
    }`}
  >
    <span
      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
        checked ? 'translate-x-6' : 'translate-x-1'
      }`}
    />
  </button>
);

export const NotificationsPage: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [prefs, setPrefs] = useState<NotificationPrefs>(() => loadNotifPrefs());
  const [savedNotice, setSavedNotice] = useState(false);

  const updatePrefs = (next: NotificationPrefs) => {
    setPrefs(next);
    saveNotifPrefs(next);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="space-y-5">
      <SettingsSubpageHeader title="Notifications & Reminders" onBack={onBack} />

      <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#F4F6F3] dark:bg-[#19211C] border border-[#E6EAE4] dark:border-[#263029] text-xs text-[#4D574F] dark:text-[#A3B0A7]">
        <Bell className="w-4 h-4 text-[#144E2D] dark:text-[#6EE7B7] shrink-0 mt-0.5" />
        <span>
          In-app budget warnings and sync alerts appear in the Activity &amp; Alerts menu in the top bar.
        </span>
      </div>

      <div className="divide-y divide-[#EAECE8] dark:divide-[#222924] border-y border-[#EAECE8] dark:border-[#222924]">
        <div className="py-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#181C19] dark:text-[#EDF2EE]">
                Budget Spending Warnings
              </p>
              <p className="text-xs text-[#647067] dark:text-[#96A399] mt-0.5">
                Warn near or over budget.
              </p>
            </div>
            <ToggleSwitch
              checked={prefs.budgetAlerts}
              onChange={(v) => updatePrefs({ ...prefs, budgetAlerts: v })}
              label="Toggle budget spending warnings"
            />
          </div>

          {prefs.budgetAlerts && (
            <div className="flex items-center justify-between gap-3 pl-1 pt-1">
              <span className="text-xs font-medium text-[#4D574F] dark:text-[#A3B0A7]">
                Warning threshold
              </span>
              <select
                aria-label="Warning threshold"
                value={prefs.alertThreshold}
                onChange={(e) =>
                  updatePrefs({ ...prefs, alertThreshold: Number(e.target.value) })
                }
                className="h-9 px-3 rounded-lg bg-white dark:bg-[#141A16] border border-[#E2E6E0] dark:border-[#2A342D] text-xs font-semibold text-[#181C19] dark:text-[#EDF2EE] tabular-nums shrink-0"
              >
                <option value={75}>75% of budget</option>
                <option value={80}>80% of budget</option>
                <option value={90}>90% of budget</option>
              </select>
            </div>
          )}
        </div>

        <div className="py-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#181C19] dark:text-[#EDF2EE]">
                Daily Logging Reminder
              </p>
              <p className="text-xs text-[#647067] dark:text-[#96A399] mt-0.5">
                Evening expense reminder.
              </p>
            </div>
            <ToggleSwitch
              checked={prefs.dailyReminder}
              onChange={(v) => updatePrefs({ ...prefs, dailyReminder: v })}
              label="Toggle daily logging reminder"
            />
          </div>

          {prefs.dailyReminder && (
            <div className="flex items-center justify-between gap-3 pl-1 pt-1">
              <span className="text-xs font-medium text-[#4D574F] dark:text-[#A3B0A7]">
                Reminder time
              </span>
              <input
                type="time"
                aria-label="Reminder time"
                value={prefs.reminderTime}
                onChange={(e) => updatePrefs({ ...prefs, reminderTime: e.target.value })}
                className="h-9 px-3 rounded-lg bg-white dark:bg-[#141A16] border border-[#E2E6E0] dark:border-[#2A342D] text-xs font-semibold text-[#181C19] dark:text-[#EDF2EE] tabular-nums shrink-0"
              />
            </div>
          )}
        </div>

        <div className="py-4 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#181C19] dark:text-[#EDF2EE]">
              Goal Milestone Updates
            </p>
            <p className="text-xs text-[#647067] dark:text-[#96A399] mt-0.5">
              Savings &amp; deadline alerts.
            </p>
          </div>
          <ToggleSwitch
            checked={prefs.goalAlerts}
            onChange={(v) => updatePrefs({ ...prefs, goalAlerts: v })}
            label="Toggle goal milestone updates"
          />
        </div>

        <div className="py-4 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#181C19] dark:text-[#EDF2EE]">
              Monthly Summary Notice
            </p>
            <p className="text-xs text-[#647067] dark:text-[#96A399] mt-0.5">
              Month-end report ready.
            </p>
          </div>
          <ToggleSwitch
            checked={prefs.monthlyDigest}
            onChange={(v) => updatePrefs({ ...prefs, monthlyDigest: v })}
            label="Toggle monthly summary notice"
          />
        </div>
      </div>

      {savedNotice && (
        <p className="text-xs font-medium text-[#15803D] dark:text-[#4ADE80]">
          Notification preferences saved.
        </p>
      )}
    </div>
  );
};

/* 5. Privacy & Security */
interface PrivacySecurityPageProps {
  userUid: string;
  userEmail?: string | null;
  discreetMode: boolean;
  onToggleDiscreetMode: (next?: boolean) => void;
  onBack: () => void;
}

export const PrivacySecurityPage: React.FC<PrivacySecurityPageProps> = ({
  userUid,
  userEmail,
  discreetMode,
  onToggleDiscreetMode,
  onBack,
}) => {
  const [privacy, setPrivacy] = useState<PrivacyPrefs>(() => loadPrivacyPrefs(userUid));
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setPrivacy(loadPrivacyPrefs(userUid));
  }, [userUid]);

  const updatePrivacy = (next: PrivacyPrefs) => {
    setPrivacy(next);
    savePrivacyPrefs(next, userUid);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="space-y-5">
      <SettingsSubpageHeader title="Privacy & Security" onBack={onBack} />

      <div className="flex items-start gap-3 p-4 rounded-2xl bg-[#EAF4EC] dark:bg-[#14251B] border border-[#D4E7D7] dark:border-[#21392B]">
        <div className="w-9 h-9 rounded-full bg-white/85 dark:bg-[#1E3829] flex items-center justify-center shrink-0 mt-0.5">
          <ShieldCheck className="w-4 h-4 text-[#144E2D] dark:text-[#6EE7B7]" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#181C19] dark:text-[#EDF2EE]">
            Private Cloud Account
          </p>
          <p className="text-xs text-[#4C5C50] dark:text-[#96A399] mt-0.5 break-words">
            Signed in{userEmail ? ` as ${userEmail}` : ''}. Your financial records are private and protected for your account only.
          </p>
        </div>
      </div>

      <div className="divide-y divide-[#EAECE8] dark:divide-[#222924] border-y border-[#EAECE8] dark:border-[#222924]">
        <div className="py-4 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#181C19] dark:text-[#EDF2EE]">
              Discreet Mode Preference
            </p>
            <p className="text-xs text-[#647067] dark:text-[#96A399] mt-0.5">
              Mask balances automatically on launch. Currently {discreetMode ? 'hidden' : 'visible'}.
            </p>
          </div>
          <ToggleSwitch
            checked={privacy.hideAmountsOnLaunch}
            onChange={(v) => {
              updatePrivacy({ ...privacy, hideAmountsOnLaunch: v });
              onToggleDiscreetMode(v);
            }}
            label="Toggle discreet mode preference"
          />
        </div>

        <div className="py-4 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#181C19] dark:text-[#EDF2EE]">
              Inactivity Session Timeout
            </p>
            <p className="text-xs text-[#647067] dark:text-[#96A399] mt-0.5">
              Locks your financial data after inactivity and requires re-verification to unlock.
            </p>
          </div>
          <select
            aria-label="Inactivity Session Timeout"
            value={privacy.autoLockTimeout}
            onChange={(e) =>
              updatePrivacy({
                ...privacy,
                autoLockTimeout: e.target.value as PrivacyPrefs['autoLockTimeout'],
              })
            }
            className="h-10 px-3 rounded-xl bg-white dark:bg-[#141A16] border border-[#E2E6E0] dark:border-[#2A342D] text-xs font-semibold text-[#181C19] dark:text-[#EDF2EE] shrink-0"
          >
            <option value="never">Keep unlocked</option>
            <option value="5m">5 minutes</option>
            <option value="15m">15 minutes</option>
          </select>
        </div>
      </div>

      {savedNotice && (
        <p className="text-xs font-medium text-[#15803D] dark:text-[#4ADE80]">
          Privacy preferences saved.
        </p>
      )}
    </div>
  );
};

/* 6. About Spendly */
const DEVELOPER_EMAIL = 'sahilsawant1619@gmail.com';

export const AboutSpendlyPage: React.FC<{
  userEmail?: string | null;
  userName?: string;
  onBack: () => void;
}> = ({ userEmail, userName, onBack }) => {
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [lastMailtoUrl, setLastMailtoUrl] = useState<string | null>(null);
  const [copiedVersion, setCopiedVersion] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyVersion = async () => {
    try {
      await navigator.clipboard.writeText('Spendly v1.0.0');
      setCopiedVersion(true);
      setTimeout(() => setCopiedVersion(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(DEVELOPER_EMAIL);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  const buildFeedbackMailto = (message: string) => {
    const subject = 'Spendly App Feedback';
    const bodyLines = [
      message.trim(),
      '',
      '---',
      userName ? `Name: ${userName}` : null,
      userEmail ? `Account: ${userEmail}` : null,
      'App: Spendly v1.0.0',
    ].filter((line): line is string => line !== null);

    return `mailto:${DEVELOPER_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyLines.join('\n'))}`;
  };

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = feedbackText.trim();
    if (!cleaned) return;

    const mailtoUrl = buildFeedbackMailto(cleaned);
    setLastMailtoUrl(mailtoUrl);

    try {
      const existing = JSON.parse(localStorage.getItem('spendly_feedback_notes') || '[]') as {
        message: string;
        at: string;
      }[];
      existing.unshift({ message: cleaned, at: new Date().toISOString() });
      localStorage.setItem('spendly_feedback_notes', JSON.stringify(existing.slice(0, 10)));
    } catch {
      // Ignore storage errors
    }

    const link = document.createElement('a');
    link.href = mailtoUrl;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setFeedbackText('');
    setFeedbackSent(true);
    setFeedbackOpen(false);
    setTimeout(() => setFeedbackSent(false), 8000);
  };

  return (
    <div className="space-y-5">
      <SettingsSubpageHeader title="About Spendly" onBack={onBack} />

      {/* App Identity */}
      <div className="rounded-2xl bg-[#EAF4EC] dark:bg-[#14251B] border border-[#D4E7D7] dark:border-[#21392B] p-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <SpendlyLogo />
          <p className="text-xs text-[#4C5C50] dark:text-[#96A399] mt-1">
            Personal finance &amp; budget tracker.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleCopyVersion()}
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-white/85 dark:bg-[#1D3225] border border-[#C9DEC9] dark:border-[#2A4635] text-xs font-semibold text-[#144E2D] dark:text-[#EDF2EE] tabular-nums cursor-pointer shrink-0"
        >
          {copiedVersion ? (
            <Check className="w-3.5 h-3.5 text-[#144E2D] dark:text-[#6EE7B7]" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
          <span>{copiedVersion ? 'Copied' : 'v1.0.0'}</span>
        </button>
      </div>

      {/* Clean Info & Developer List */}
      <div className="divide-y divide-[#EAECE8] dark:divide-[#222924] border-y border-[#EAECE8] dark:border-[#222924]">
        {/* Developer Section */}
        <div className="py-4 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#181C19] dark:text-[#EDF2EE]">Developer</p>
            <a
              href={`mailto:${DEVELOPER_EMAIL}`}
              className="text-xs text-[#144E2D] dark:text-[#6EE7B7] hover:underline mt-0.5 block truncate"
            >
              {DEVELOPER_EMAIL}
            </a>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void handleCopyEmail()}
              aria-label="Copy developer email"
              className="w-9 h-9 rounded-xl border border-[#E2E6E0] dark:border-[#2A342D] flex items-center justify-center text-[#353C37] dark:text-[#C5D1C8] hover:bg-[#F4F6F3] dark:hover:bg-[#1E2621] transition-colors cursor-pointer"
            >
              {copiedEmail ? (
                <Check className="w-3.5 h-3.5 text-[#144E2D] dark:text-[#6EE7B7]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
            <a
              href={`mailto:${DEVELOPER_EMAIL}?subject=Spendly%20Feedback`}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-[#EFF5F0] hover:bg-[#E2EDE4] dark:bg-[#1A2A20] dark:hover:bg-[#23382B] text-[#144E2D] dark:text-[#6EE7B7] text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Email</span>
            </a>
          </div>
        </div>

        {/* Privacy */}
        <div className="py-4 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#181C19] dark:text-[#EDF2EE]">
              Data &amp; Privacy
            </p>
            <p className="text-xs text-[#647067] dark:text-[#96A399] mt-0.5">
              Private to your signed-in account.
            </p>
          </div>
          <span className="text-xs font-medium text-[#144E2D] dark:text-[#6EE7B7] shrink-0">
            Protected
          </span>
        </div>

        {/* Feedback */}
        <div className="py-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#181C19] dark:text-[#EDF2EE]">Feedback</p>
              <p className="text-xs text-[#647067] dark:text-[#96A399] mt-0.5">
                {feedbackSent ? (
                  <span className="text-[#144E2D] dark:text-[#6EE7B7]">
                    Opening email to {DEVELOPER_EMAIL}.{' '}
                    {lastMailtoUrl && (
                      <a
                        href={lastMailtoUrl}
                        className="underline font-semibold hover:opacity-80"
                      >
                        Open Mail App
                      </a>
                    )}
                  </span>
                ) : (
                  `Send feedback to ${DEVELOPER_EMAIL}.`
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFeedbackOpen((prev) => !prev)}
              className="h-9 px-3.5 rounded-xl border border-[#E2E6E0] dark:border-[#2A342D] text-xs font-semibold text-[#181C19] dark:text-[#EDF2EE] hover:bg-[#F4F6F3] dark:hover:bg-[#1E2621] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              {feedbackOpen ? 'Close' : 'Write'}
            </button>
          </div>

          {feedbackOpen && (
            <form onSubmit={handleFeedbackSubmit} className="space-y-2 pt-1">
              <textarea
                id="spendly-feedback"
                rows={2}
                maxLength={400}
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                placeholder="Write your feedback..."
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#141A16] border border-[#E2E6E0] dark:border-[#2A342D] text-xs sm:text-[13px] leading-relaxed text-[#181C19] dark:text-[#EDF2EE] placeholder:text-[#8A958C] dark:placeholder:text-[#6B786F] focus:outline-none focus:border-[#144E2D] dark:focus:border-[#4ADE80] resize-none"
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-[#647067] dark:text-[#96A399] truncate">
                  Opens your mail app
                </span>
                <button
                  type="submit"
                  disabled={!feedbackText.trim()}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#144E2D] hover:bg-[#0E3A21] disabled:opacity-50 dark:bg-[#1E6B3F] dark:hover:bg-[#185733] text-white text-xs font-semibold cursor-pointer disabled:cursor-not-allowed transition-colors shrink-0"
                >
                  <Mail className="w-3 h-3" />
                  <span>Send</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
