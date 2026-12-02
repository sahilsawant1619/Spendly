import React, { startTransition, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  deleteUser,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { disableNetwork, enableNetwork } from 'firebase/firestore';
import { AlertCircle, Calendar, CheckCircle2, ChevronDown, LogOut, Plus, RefreshCw, WifiOff } from 'lucide-react';
import { AnalyticsView } from './components/analytics/AnalyticsView';
import { AuthScreen } from './components/auth/AuthScreen';
import { OnboardingChoiceScreen } from './components/auth/OnboardingChoiceScreen';
import { SessionLockScreen } from './components/auth/SessionLockScreen';
import { VerifyEmailScreen } from './components/auth/VerifyEmailScreen';
import { InsightPanel } from './components/dashboard/InsightPanel';
import { QuickActions } from './components/dashboard/QuickActions';
import { QuickAddExpenseBar } from './components/dashboard/QuickAddExpenseBar';
import { RecentTransactions } from './components/dashboard/RecentTransactions';
import { SpendingOverview } from './components/dashboard/SpendingOverview';
import { SummaryCards } from './components/dashboard/SummaryCards';
import { BudgetModal } from './components/goals/BudgetModal';
import { GoalModal } from './components/goals/GoalModal';
import { GoalsView } from './components/goals/GoalsView';
import { Header } from './components/layout/Header';
import { Sidebar, SpendlyLogo } from './components/layout/Sidebar';
import { NotificationsView } from './components/notifications/NotificationsView';
import { ReportsView } from './components/reports/ReportsView';
import { SettingsSection, SettingsView } from './components/settings/SettingsView';
import { TransactionModal } from './components/transactions/TransactionModal';
import {
  CompletedTransactionReceipt,
  pickNextFinanceTagline,
  TransactionSuccessOverlay,
} from './components/transactions/TransactionSuccessOverlay';
import { TransactionsView } from './components/transactions/TransactionsView';
import { DEFAULT_SETTINGS } from './data/demoData';
import {
  auth,
  clearLocalFirestoreCache,
  db,
  googleProvider,
  isOfflineFirestoreError,
  SafeFirestoreError,
} from './firebase';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  AppSettings,
  FinancialGoal,
  NavTab,
  OverviewRange,
  Transaction,
  TransactionType,
} from './types/finance';
import { consumePendingAuthRedirect, prepareGoogleAccountSelector } from './utils/authHelpers';
import { DiscreetModeContext } from './utils/discreetContext';
import {
  calculateCategoryBreakdown,
  calculateFinancialInsight,
  calculateMonthMetrics,
  exportTransactionsToCSV,
  formatMonthLabel,
  getAvailableMonths,
  getMonthKey,
  getTodayISO,
  setCurrencyMasking,
} from './utils/finance';
import {
  clearUserCollections,
  contributeGoalDoc,
  createGoalDoc,
  createTransactionDoc,
  deleteAccountData,
  deleteGoalDoc,
  deleteTransactionDoc,
  ensureUserProfile,
  seedDemoDataForUser,
  subscribeGoals,
  subscribeTransactions,
  subscribeUserProfile,
  updateGoalDoc,
  updateTransactionDoc,
  updateUserSettingsDoc,
} from './utils/firestoreService';
import {
  buildNotifications,
  loadDismissedNotificationIds,
  loadNotifPrefs,
  loadSeenNotificationIds,
  NOTIF_PREFS_EVENT,
  NOTIF_STORAGE_KEY,
  NotificationPrefs,
  saveDismissedNotificationIds,
  saveSeenNotificationIds,
} from './utils/notifications';
import {
  clearAllUserLocalStorage,
  consumeJustSignedOut,
  DEFAULT_PRIVACY_PREFS,
  getAutoLockDurationMs,
  isSessionLockedOrExpired,
  loadDiscreetModeOverride,
  loadPrivacyPrefs,
  lockStateKeyForUser,
  mapReauthError,
  markJustSignedOut,
  markSessionLocked,
  PRIVACY_PREFS_EVENT,
  PrivacyPrefs,
  recordSessionActivity,
  saveDiscreetModeOverride,
  unlockSessionState,
} from './utils/privacy';

interface SpendlyHistoryState {
  spendly: true;
  tab: NavTab;
  settingsSection: SettingsSection | null;
}

function isSpendlyHistoryState(state: unknown): state is SpendlyHistoryState {
  return (
    typeof state === 'object' &&
    state !== null &&
    (state as { spendly?: unknown }).spendly === true &&
    typeof (state as { tab?: unknown }).tab === 'string'
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [skipAuthSplash] = useState<boolean>(() => consumeJustSignedOut());
  const [verificationTick, setVerificationTick] = useState(0);
  const [firestoreReady, setFirestoreReady] = useState(false);
  const [onboardingPending, setOnboardingPending] = useState(false);
  const [onboardingCheckedUid, setOnboardingCheckedUid] = useState<string | null>(null);
  const [loadingSampleData, setLoadingSampleData] = useState(false);
  const [offlineError, setOfflineError] = useState<string | null>(null);
  const [asyncError, setAsyncError] = useState<Error | null>(null);
  const [redirectAuthError, setRedirectAuthError] = useState<string | null>(null);

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [goals, setGoals] = useState<FinancialGoal[]>([]);
  const [settings, setSettings] = useState<AppSettings>(() => {
    const cachedTheme =
      typeof window !== 'undefined' && localStorage.getItem('spendly_theme') === 'dark'
        ? 'dark'
        : 'light';
    return { ...DEFAULT_SETTINGS, theme: cachedTheme };
  });

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [settingsSection, setSettingsSection] = useState<SettingsSection | null>(null);
  const previousTabRef = useRef<NavTab>('dashboard');
  const activeTabRef = useRef<NavTab>(activeTab);
  activeTabRef.current = activeTab;
  const settingsSectionRef = useRef<SettingsSection | null>(settingsSection);
  settingsSectionRef.current = settingsSection;
  const [selectedMonth, setSelectedMonth] = useState<string>(() => getMonthKey(getTodayISO()));
  const [overviewRange, setOverviewRange] = useState<OverviewRange>('this_month');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Notifications state (shared between Header badge and dedicated NotificationsView)
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>(() => loadNotifPrefs());
  const [dismissedNotifIds, setDismissedNotifIds] = useState<string[]>(() =>
    loadDismissedNotificationIds()
  );
  const [seenNotifIds, setSeenNotifIds] = useState<string[]>(() =>
    loadSeenNotificationIds()
  );
  const [notifClockTick, setNotifClockTick] = useState(0);

  // Month picker dropdown state
  const [monthMenuOpen, setMonthMenuOpen] = useState(false);
  const monthMenuRef = useRef<HTMLDivElement>(null);

  // Modals state
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txModalType, setTxModalType] = useState<TransactionType>('expense');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<FinancialGoal | null>(null);

  const [budgetModalOpen, setBudgetModalOpen] = useState(false);

  // Google Pay style transaction confirmation overlay state
  const [txReceipt, setTxReceipt] = useState<CompletedTransactionReceipt | null>(null);
  const txReceiptTimerRef = useRef<number | null>(null);
  const txModalCloseTimerRef = useRef<number | null>(null);

  // Privacy controls: Discreet Mode & Inactivity Session Lock
  const [privacyPrefs, setPrivacyPrefs] = useState<PrivacyPrefs>(() => ({
    ...DEFAULT_PRIVACY_PREFS,
  }));
  const [discreetMode, setDiscreetMode] = useState<boolean>(false);
  const [sessionLocked, setSessionLocked] = useState<boolean>(false);

  // Active Firestore listener unsubscribe registry for safe sign-out / account deletion teardown
  const activeUnsubsRef = useRef<(() => void)[]>([]);
  const signingOutRef = useRef<boolean>(false);
  const savingTxRef = useRef<boolean>(false);
  const deletingTxIdsRef = useRef<Set<string>>(new Set());
  const latestUserRef = useRef<User | null>(user);
  latestUserRef.current = user;
  const latestSettingsRef = useRef<AppSettings>(settings);
  latestSettingsRef.current = settings;
  const latestTransactionsRef = useRef<Transaction[]>(transactions);
  latestTransactionsRef.current = transactions;
  const latestGoalsRef = useRef<FinancialGoal[]>(goals);
  latestGoalsRef.current = goals;
  const selectedMonthRef = useRef<string>(selectedMonth);
  selectedMonthRef.current = selectedMonth;

  const userUid = user?.uid ?? null;
  const userEmailVerified = Boolean(user?.emailVerified);

  // Network connectivity tracking
  const isOnline = useOnlineStatus();
  const prevOnlineRef = useRef<boolean>(isOnline);
  const [showOfflineNotice, setShowOfflineNotice] = useState<boolean>(() => !isOnline);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<{ text: string; tone: 'success' | 'error' } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Synchronize currency masking immediately before child components render
  setCurrencyMasking(discreetMode);

  const detachActiveListeners = useCallback(() => {
    for (const unsub of activeUnsubsRef.current) {
      try {
        unsub();
      } catch {
        // Ignore teardown errors
      }
    }
    activeUnsubsRef.current = [];
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (!isSpendlyHistoryState(window.history.state)) {
      try {
        window.history.replaceState(
          {
            spendly: true,
            tab: activeTabRef.current,
            settingsSection: settingsSectionRef.current,
          } satisfies SpendlyHistoryState,
          ''
        );
      } catch {
        // Ignore history errors in restricted environments
      }
    }

    const handlePopState = (event: PopStateEvent) => {
      const state = event.state;
      if (isSpendlyHistoryState(state)) {
        if (state.tab !== 'notifications') {
          previousTabRef.current = state.tab;
        }
        setActiveTab(state.tab);
        setSettingsSection(state.tab === 'settings' ? state.settingsSection ?? null : null);
        return;
      }

      if (activeTabRef.current === 'settings' && settingsSectionRef.current !== null) {
        setSettingsSection(null);
        return;
      }
      if (activeTabRef.current !== 'dashboard') {
        setActiveTab('dashboard');
        setSettingsSection(null);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    return () => {
      if (txReceiptTimerRef.current) {
        window.clearTimeout(txReceiptTimerRef.current);
      }
      if (txModalCloseTimerRef.current) {
        window.clearTimeout(txModalCloseTimerRef.current);
      }
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((msg: string, tone: 'success' | 'error' = 'success') => {
    setToastMessage({ text: msg, tone });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, tone === 'error' ? 4500 : 3000);
  }, []);

  // Automatically show offline popup for 3.5s when offline, and pause/resume Firestore network cleanly
  useEffect(() => {
    const wasOnline = prevOnlineRef.current;
    prevOnlineRef.current = isOnline;

    if (!isOnline) {
      if (db) {
        void disableNetwork(db).catch(() => undefined);
      }
      setShowOfflineNotice(true);
      const timer = window.setTimeout(() => {
        setShowOfflineNotice(false);
      }, 3500);
      return () => window.clearTimeout(timer);
    }

    setShowOfflineNotice(false);
    if (!wasOnline) {
      if (db) {
        void enableNetwork(db).catch(() => undefined);
      }
      const activeUser = latestUserRef.current;
      if (activeUser && activeUser.emailVerified) {
        void ensureUserProfile(activeUser).catch(() => undefined);
      }
      if (userUid) {
        setOfflineError(null);
        showToast('Back online — syncing your changes.');
      }
    }
  }, [isOnline, userUid, showToast]);

  // Throw async Firestore errors during render so ErrorBoundary catches them cleanly
  if (asyncError) {
    throw asyncError;
  }

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('spendly_theme', settings.theme);
    } catch {
      // Ignore storage errors
    }
  }, [settings.theme]);

  // Listen to Firebase Auth state and resolve any mobile redirect sign-in / re-auth result
  useEffect(() => {
    let active = true;
    void consumePendingAuthRedirect(auth).then(({ error, reauthenticatedUid }) => {
      if (!active) return;
      if (error) {
        setRedirectAuthError(error);
      }
      if (reauthenticatedUid) {
        unlockSessionState(reauthenticatedUid);
        setSessionLocked(false);
      }
    });

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser && firebaseUser.emailVerified) {
        const prefs = loadPrivacyPrefs(firebaseUser.uid);
        setPrivacyPrefs(prefs);
        const initialDiscreet = loadDiscreetModeOverride(
          firebaseUser.uid,
          prefs.hideAmountsOnLaunch
        );
        setDiscreetMode(initialDiscreet);
        setCurrencyMasking(initialDiscreet);

        if (isSessionLockedOrExpired(firebaseUser.uid, prefs.autoLockTimeout)) {
          markSessionLocked(firebaseUser.uid);
          setSessionLocked(true);
        } else {
          recordSessionActivity(firebaseUser.uid);
          setSessionLocked(false);
        }
      } else {
        setTransactions([]);
        setGoals([]);
        setFirestoreReady(false);
        setOnboardingPending(false);
        setOnboardingCheckedUid(null);
        setLoadingSampleData(false);
        setTxReceipt(null);
        setSessionLocked(false);
        setDiscreetMode(false);
        setCurrencyMasking(false);
        setPrivacyPrefs({ ...DEFAULT_PRIVACY_PREFS });
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Listen for live privacy preference updates from Settings -> Privacy & Security
  useEffect(() => {
    if (!user?.uid) return;
    const uid = user.uid;

    const handlePrivacyEvent = (event: Event) => {
      const detail = (event as CustomEvent<PrivacyPrefs>).detail;
      const next = detail ?? loadPrivacyPrefs(uid);
      setPrivacyPrefs(next);
      if (next.autoLockTimeout !== 'never') {
        recordSessionActivity(uid);
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === lockStateKeyForUser(uid)) {
        const latestPrefs = loadPrivacyPrefs(uid);
        if (isSessionLockedOrExpired(uid, latestPrefs.autoLockTimeout)) {
          setSessionLocked(true);
        }
      }
    };

    window.addEventListener(PRIVACY_PREFS_EVENT, handlePrivacyEvent);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(PRIVACY_PREFS_EVENT, handlePrivacyEvent);
      window.removeEventListener('storage', handleStorage);
    };
  }, [user?.uid]);

  // Enforce Inactivity Session Timeout across user interactions and tab visibility changes
  useEffect(() => {
    if (!authReady || !userUid || !userEmailVerified || sessionLocked) {
      return;
    }

    const durationMs = getAutoLockDurationMs(privacyPrefs.autoLockTimeout);
    if (durationMs === null) {
      return;
    }

    const uid = userUid;
    let timeoutId: number | undefined;
    let lastRecorded = Date.now();

    const triggerLock = () => {
      markSessionLocked(uid);
      setSessionLocked(true);
    };

    const scheduleTimer = () => {
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
      timeoutId = window.setTimeout(() => {
        if (isSessionLockedOrExpired(uid, privacyPrefs.autoLockTimeout)) {
          triggerLock();
        }
      }, durationMs);
    };

    const checkExpiryNow = () => {
      if (isSessionLockedOrExpired(uid, privacyPrefs.autoLockTimeout)) {
        triggerLock();
        return true;
      }
      return false;
    };

    if (checkExpiryNow()) {
      return;
    }

    recordSessionActivity(uid, lastRecorded);
    scheduleTimer();

    const handleActivity = () => {
      const now = Date.now();
      // Throttle localStorage writes and timer resets to once every 2 seconds
      if (now - lastRecorded >= 2000) {
        lastRecorded = now;
        recordSessionActivity(uid, now);
        scheduleTimer();
      }
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        if (!checkExpiryNow()) {
          scheduleTimer();
        }
      }
    };

    const activityEvents: (keyof WindowEventMap)[] = [
      'pointerdown',
      'keydown',
      'touchstart',
      'scroll',
    ];

    for (const evt of activityEvents) {
      window.addEventListener(evt, handleActivity, { passive: true });
    }
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    const wallClockInterval = window.setInterval(() => {
      checkExpiryNow();
    }, 15_000);

    return () => {
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
      window.clearInterval(wallClockInterval);
      for (const evt of activityEvents) {
        window.removeEventListener(evt, handleActivity);
      }
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
    };
  }, [authReady, userUid, userEmailVerified, sessionLocked, privacyPrefs.autoLockTimeout]);

  // Attach Firestore listeners when auth is ready AND user has verified email (works online & offline)
  useEffect(() => {
    const activeUser = latestUserRef.current;
    if (!authReady || !activeUser || !userUid || !userEmailVerified) {
      return;
    }

    let cancelled = false;
    let unsubProfile: (() => void) | undefined;
    let unsubTransactions: (() => void) | undefined;
    let unsubGoals: (() => void) | undefined;
    let readyFallbackTimer: number | undefined;

    setFirestoreReady(false);
    setOfflineError(null);

    const pendingKey = `spendly_onboarding_pending_${userUid}`;
    const settingsCacheKey = `spendly_settings_cache_${userUid}`;

    // Hydrate cached settings immediately so offline cold launches feel instant
    try {
      const cachedRaw = localStorage.getItem(settingsCacheKey);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw) as Partial<AppSettings>;
        setSettings((prev) => ({
          ...prev,
          ...parsed,
        }));
      }
    } catch {
      // Ignore storage errors
    }

    (async () => {
      try {
        // Refresh token when verificationTick advances so Firestore rules see email_verified=true;
        // otherwise use cached token so offline cold boots open seamlessly
        if (typeof navigator === 'undefined' || navigator.onLine) {
          await activeUser.getIdToken(verificationTick > 0).catch(() => undefined);
        }
        if (cancelled) return;
        const { isNewUser } = await ensureUserProfile(activeUser);
        if (cancelled) return;

        if (isNewUser) {
          try {
            localStorage.setItem(pendingKey, '1');
          } catch {
            // Ignore storage errors
          }
          setOnboardingPending(true);
        } else {
          let hasPendingFlag = false;
          try {
            hasPendingFlag = localStorage.getItem(pendingKey) === '1';
          } catch {
            hasPendingFlag = false;
          }
          setOnboardingPending(hasPendingFlag);
        }
        setOnboardingCheckedUid(userUid);

        const handleListenerFailure = (err: Error) => {
          if (cancelled) return;
          if (err instanceof SafeFirestoreError && err.category === 'offline') {
            setFirestoreReady(true);
            showToast(err.message, 'error');
            return;
          }
          if (isOfflineFirestoreError(err)) {
            setFirestoreReady(true);
            return;
          }
          setAsyncError(err);
        };

        unsubProfile = subscribeUserProfile(
          userUid,
          (nextSettings) => {
            if (!cancelled) {
              setSettings((prev) => {
                if (
                  prev.userName === nextSettings.userName &&
                  prev.currency === nextSettings.currency &&
                  prev.theme === nextSettings.theme &&
                  prev.monthlyBudget === nextSettings.monthlyBudget
                ) {
                  return prev;
                }
                return nextSettings;
              });
              try {
                localStorage.setItem(settingsCacheKey, JSON.stringify(nextSettings));
              } catch {
                // Ignore storage errors
              }
            }
          },
          handleListenerFailure
        );

        unsubTransactions = subscribeTransactions(
          userUid,
          (txs) => {
            if (!cancelled) {
              if (readyFallbackTimer !== undefined) {
                window.clearTimeout(readyFallbackTimer);
                readyFallbackTimer = undefined;
              }
              startTransition(() => {
                setTransactions(txs);
                if (txs.length > 0) {
                  try {
                    localStorage.removeItem(pendingKey);
                  } catch {
                    // Ignore storage errors
                  }
                  setOnboardingPending(false);
                }
                setFirestoreReady(true);
              });
            }
          },
          handleListenerFailure
        );

        unsubGoals = subscribeGoals(
          userUid,
          (nextGoals) => {
            if (!cancelled) setGoals(nextGoals);
          },
          handleListenerFailure
        );

        activeUnsubsRef.current = [unsubProfile, unsubTransactions, unsubGoals];

        // Ensure offline or stalled ("lie-fi") mobile launches never get stuck on loading skeleton
        const readyDelay = typeof navigator !== 'undefined' && !navigator.onLine ? 400 : 2800;
        readyFallbackTimer = window.setTimeout(() => {
          if (!cancelled) {
            setFirestoreReady(true);
          }
        }, readyDelay);
      } catch (err) {
        if (!cancelled) {
          if (
            isOfflineFirestoreError(err) ||
            (err instanceof SafeFirestoreError && err.category === 'offline')
          ) {
            // Do not lock the user out when offline — let them use local cache
            setOnboardingCheckedUid(userUid);
            setFirestoreReady(true);
          } else {
            setAsyncError(err instanceof Error ? err : new Error(String(err)));
          }
        }
      }
    })();

    return () => {
      cancelled = true;
      if (readyFallbackTimer !== undefined) {
        window.clearTimeout(readyFallbackTimer);
      }
      unsubProfile?.();
      unsubTransactions?.();
      unsubGoals?.();
      activeUnsubsRef.current = [];
    };
  }, [authReady, userUid, userEmailVerified, verificationTick, showToast]);

  // Close month menu on outside click
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (monthMenuRef.current && !monthMenuRef.current.contains(e.target as Node)) {
        setMonthMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const availableMonths = useMemo(
    () => getAvailableMonths(transactions),
    [transactions]
  );

  useEffect(() => {
    if (!availableMonths.includes(selectedMonth) && availableMonths.length > 0) {
      setSelectedMonth(availableMonths[0]);
    }
  }, [availableMonths, selectedMonth]);

  // Core derived metrics
  const monthMetrics = useMemo(
    () => calculateMonthMetrics(transactions, selectedMonth),
    [transactions, selectedMonth]
  );

  const spendingBreakdown = useMemo(
    () => calculateCategoryBreakdown(transactions, selectedMonth, overviewRange, 5),
    [transactions, selectedMonth, overviewRange]
  );

  const financialInsight = useMemo(
    () =>
      calculateFinancialInsight(
        monthMetrics,
        settings.monthlyBudget,
        settings.currency
      ),
    [monthMetrics, settings.monthlyBudget, settings.currency, discreetMode]
  );

  const deferredSearchQuery = useDeferredValue(searchQuery);

  const dashboardRecentTransactions = useMemo(() => {
    const q = deferredSearchQuery.trim().toLowerCase();
    return transactions
      .filter((tx) => {
        if (getMonthKey(tx.date) !== selectedMonth) return false;
        if (!q) return true;
        const hay = `${tx.title} ${tx.category} ${tx.paymentMethod} ${tx.notes || ''}`.toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  }, [transactions, selectedMonth, deferredSearchQuery]);

  const defaultTxDate = useMemo(() => {
    const today = getTodayISO();
    if (getMonthKey(today) === selectedMonth) return today;
    return `${selectedMonth}-15`;
  }, [selectedMonth]);

  // Listen for live preference updates from Settings -> Notifications & Reminders
  useEffect(() => {
    const handleCustomUpdate = (event: Event) => {
      const detail = (event as CustomEvent<NotificationPrefs>).detail;
      setNotifPrefs(detail ?? loadNotifPrefs());
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === NOTIF_STORAGE_KEY) {
        setNotifPrefs(loadNotifPrefs());
      }
    };

    window.addEventListener(NOTIF_PREFS_EVENT, handleCustomUpdate);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(NOTIF_PREFS_EVENT, handleCustomUpdate);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  // Re-evaluate daily reminder once per minute when enabled
  useEffect(() => {
    if (!notifPrefs.dailyReminder) return;
    const timer = window.setInterval(() => {
      setNotifClockTick((t) => t + 1);
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [notifPrefs.dailyReminder]);

  const allNotifications = useMemo(
    () =>
      buildNotifications({
        prefs: notifPrefs,
        monthlyBudget: settings.monthlyBudget,
        currentMonthExpenses: monthMetrics.totalExpenses,
        currentMonthIncome: monthMetrics.totalIncome,
        selectedMonth,
        currency: settings.currency,
        transactions,
        goals,
        now: new Date(),
      }),
    [
      notifPrefs,
      settings.monthlyBudget,
      monthMetrics.totalExpenses,
      monthMetrics.totalIncome,
      selectedMonth,
      settings.currency,
      transactions,
      goals,
      notifClockTick,
      discreetMode,
    ]
  );

  const dismissedNotifSet = useMemo(() => new Set(dismissedNotifIds), [dismissedNotifIds]);
  const seenNotifSet = useMemo(() => new Set(seenNotifIds), [seenNotifIds]);

  const visibleNotifications = useMemo(
    () => allNotifications.filter((n) => !dismissedNotifSet.has(n.id)),
    [allNotifications, dismissedNotifSet]
  );

  // Mark visible notifications as seen whenever the user views the Notifications page
  useEffect(() => {
    if (activeTab !== 'notifications' || visibleNotifications.length === 0) return;
    setSeenNotifIds((prev) => {
      const prevSet = new Set(prev);
      const missing = visibleNotifications
        .map((n) => n.id)
        .filter((id) => !prevSet.has(id));
      if (missing.length === 0) return prev;
      const next = [...prev, ...missing];
      saveSeenNotificationIds(next);
      return next;
    });
  }, [activeTab, visibleNotifications]);

  const unseenNotifications = useMemo(
    () => visibleNotifications.filter((n) => !seenNotifSet.has(n.id)),
    [visibleNotifications, seenNotifSet]
  );

  const dismissedNotifCount = allNotifications.length - visibleNotifications.length;
  const hasWarningNotification = unseenNotifications.some((n) => n.tone === 'warn');

  const handleSignOut = useCallback(async () => {
    if (signingOutRef.current) return;
    signingOutRef.current = true;
    try {
      // 1. Detach all active Firestore snapshot listeners BEFORE touching persistence
      detachActiveListeners();
      // 2. Purge all user-specific localStorage / sessionStorage keys
      clearAllUserLocalStorage();
      // Mark sign-out reload so AuthScreen opens directly without the loading splash
      markJustSignedOut();
      // 3. Reset in-memory financial state immediately
      setTransactions([]);
      setGoals([]);
      setSessionLocked(false);
      setDiscreetMode(false);
      setCurrencyMasking(false);
      // 4. Sign out of Firebase Auth
      await signOut(auth);
      // 5. Terminate Firestore and clear local IndexedDB cache safely (bounded so mobile never hangs)
      await Promise.race([
        clearLocalFirestoreCache(),
        new Promise<void>((resolve) => window.setTimeout(resolve, 1500)),
      ]);
    } finally {
      // Reload ensures a brand-new Firestore instance initializes cleanly on the next login
      window.location.reload();
    }
  }, [detachActiveListeners]);

  const pushNavigationState = useCallback((tab: NavTab, section: SettingsSection | null) => {
    if (typeof window === 'undefined') return;
    try {
      const current = window.history.state;
      if (
        isSpendlyHistoryState(current) &&
        current.tab === tab &&
        current.settingsSection === section
      ) {
        return;
      }
      window.history.pushState(
        { spendly: true, tab, settingsSection: section } satisfies SpendlyHistoryState,
        ''
      );
    } catch {
      // Ignore history errors in restricted environments
    }
  }, []);

  const handleSelectTab = useCallback(
    (tab: NavTab) => {
      if (tab === activeTabRef.current) {
        if (tab === 'settings' && settingsSectionRef.current !== null) {
          const current = typeof window !== 'undefined' ? window.history.state : null;
          if (
            isSpendlyHistoryState(current) &&
            current.tab === 'settings' &&
            current.settingsSection !== null
          ) {
            window.history.back();
          } else {
            setSettingsSection(null);
          }
        }
        return;
      }
      if (tab !== 'notifications') {
        previousTabRef.current = tab;
      }
      setActiveTab(tab);
      setSettingsSection(null);
      pushNavigationState(tab, null);
    },
    [pushNavigationState]
  );

  const handleSelectSettingsSection = useCallback(
    (section: SettingsSection) => {
      setSettingsSection(section);
      pushNavigationState('settings', section);
    },
    [pushNavigationState]
  );

  const handleBackFromSettingsSection = useCallback(() => {
    if (typeof window !== 'undefined') {
      const current = window.history.state;
      if (
        isSpendlyHistoryState(current) &&
        current.tab === 'settings' &&
        current.settingsSection !== null
      ) {
        window.history.back();
        return;
      }
    }
    setSettingsSection(null);
  }, []);

  const handleSearchSubmit = useCallback(() => {
    handleSelectTab('transactions');
  }, [handleSelectTab]);

  const handleViewTransactions = useCallback(() => {
    handleSelectTab('transactions');
  }, [handleSelectTab]);

  const handleViewAnalytics = useCallback(() => {
    handleSelectTab('analytics');
  }, [handleSelectTab]);

  const handleReturnFromNotifications = useCallback(() => {
    if (typeof window !== 'undefined') {
      const current = window.history.state;
      if (isSpendlyHistoryState(current) && current.tab === 'notifications') {
        window.history.back();
        return;
      }
    }
    setActiveTab(previousTabRef.current || 'dashboard');
  }, []);

  const handleToggleNotifications = useCallback(() => {
    if (activeTabRef.current === 'notifications') {
      handleReturnFromNotifications();
      return;
    }
    previousTabRef.current = activeTabRef.current;
    setActiveTab('notifications');
    setSettingsSection(null);
    pushNavigationState('notifications', null);
  }, [handleReturnFromNotifications, pushNavigationState]);

  const handleDismissNotification = useCallback((id: string) => {
    setDismissedNotifIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      saveDismissedNotificationIds(next);
      return next;
    });
  }, []);

  const handleClearAllNotifications = useCallback(() => {
    setDismissedNotifIds((prev) => {
      const next = Array.from(new Set([...prev, ...allNotifications.map((n) => n.id)]));
      saveDismissedNotificationIds(next);
      return next;
    });
  }, [allNotifications]);

  const handleRestoreNotifications = useCallback(() => {
    setDismissedNotifIds([]);
    saveDismissedNotificationIds([]);
  }, []);

  const updateSettings = useCallback(async (next: AppSettings) => {
    const uid = latestUserRef.current?.uid;
    if (!uid) return;
    const prev = latestSettingsRef.current;
    if (
      prev.userName === next.userName &&
      prev.currency === next.currency &&
      prev.theme === next.theme &&
      prev.monthlyBudget === next.monthlyBudget
    ) {
      return;
    }
    setSettings(next);
    try {
      await updateUserSettingsDoc(uid, next);
    } catch (err) {
      setSettings(prev);
      showToast(
        err instanceof Error ? err.message : 'Unable to save settings right now. Please try again.',
        'error'
      );
    }
  }, [showToast]);

  const handleToggleTheme = useCallback(() => {
    const curr = latestSettingsRef.current;
    void updateSettings({
      ...curr,
      theme: curr.theme === 'dark' ? 'light' : 'dark',
    });
  }, [updateSettings]);

  const handleOpenAddTx = useCallback((type: TransactionType = 'expense') => {
    setEditingTx(null);
    setTxModalType(type);
    setTxModalOpen(true);
  }, []);

  const handleOpenExpense = useCallback(() => {
    handleOpenAddTx('expense');
  }, [handleOpenAddTx]);

  const handleOpenIncome = useCallback(() => {
    handleOpenAddTx('income');
  }, [handleOpenAddTx]);

  const handleOpenEditTx = useCallback((tx: Transaction) => {
    setEditingTx(tx);
    setTxModalType(tx.type);
    setTxModalOpen(true);
  }, []);

  const handleCloseTxModal = useCallback(() => {
    setTxModalOpen(false);
    setEditingTx(null);
  }, []);

  const handleSaveTx = useCallback(
    async (data: Omit<Transaction, 'id' | 'createdAt'>, existingId?: string) => {
      const uid = latestUserRef.current?.uid;
      if (!uid) return;

      if (existingId) {
        if (savingTxRef.current) return;
        savingTxRef.current = true;
        try {
          await updateTransactionDoc(uid, existingId, data);
          showToast('Transaction updated.');
        } catch (err) {
          setTxModalOpen(false);
          setEditingTx(null);
          showToast(
            err instanceof Error
              ? err.message
              : 'Unable to update transaction right now. Please try again.',
            'error'
          );
        } finally {
          savingTxRef.current = false;
        }
        return;
      }

      if (savingTxRef.current) return;
      savingTxRef.current = true;

      try {
        if (txReceiptTimerRef.current) {
          window.clearTimeout(txReceiptTimerRef.current);
          txReceiptTimerRef.current = null;
        }
        if (txModalCloseTimerRef.current) {
          window.clearTimeout(txModalCloseTimerRef.current);
          txModalCloseTimerRef.current = null;
        }

        const recordedAt = Date.now();
        const tagline = pickNextFinanceTagline(data.type);

        // Immediately mount opaque overlay ABOVE the modal (zero Home screen flash)
        setTxReceipt({
          ...data,
          recordedAt,
          tagline,
          phase: 'processing',
        });

        // Silently close the modal and start the Firestore write right after the overlay fade-in completes
        txModalCloseTimerRef.current = window.setTimeout(() => {
          setTxModalOpen(false);
          setEditingTx(null);
          txModalCloseTimerRef.current = null;
        }, 140);

        await new Promise<void>((resolve) => {
          window.setTimeout(resolve, 130);
        });

        await Promise.all([
          createTransactionDoc(uid, data),
          new Promise<void>((resolve) => {
            window.setTimeout(resolve, 620);
          }),
        ]);

        const txMonth = getMonthKey(data.date);
        if (txMonth !== selectedMonthRef.current) {
          setSelectedMonth(txMonth);
        }

        setTxReceipt({
          ...data,
          recordedAt,
          tagline,
          phase: 'confirmed',
        });

        txReceiptTimerRef.current = window.setTimeout(() => {
          setTxReceipt((prev) => (prev ? { ...prev, phase: 'details' } : null));
          txReceiptTimerRef.current = null;
        }, 1200);
      } catch (err) {
        if (txModalCloseTimerRef.current) {
          window.clearTimeout(txModalCloseTimerRef.current);
          txModalCloseTimerRef.current = null;
        }
        setTxModalOpen(false);
        setEditingTx(null);
        setTxReceipt(null);
        showToast(
          err instanceof Error
            ? err.message
            : 'Unable to save transaction right now. Please try again.',
          'error'
        );
      } finally {
        savingTxRef.current = false;
      }
    },
    [showToast]
  );

  const handleTransactionReceiptDone = useCallback(() => {
    if (txReceiptTimerRef.current) {
      window.clearTimeout(txReceiptTimerRef.current);
      txReceiptTimerRef.current = null;
    }
    setTxReceipt(null);
    handleSelectTab('dashboard');
  }, [handleSelectTab]);

  const handleDeleteTx = useCallback(
    async (id: string) => {
      const uid = latestUserRef.current?.uid;
      if (!uid || deletingTxIdsRef.current.has(id)) return;
      deletingTxIdsRef.current.add(id);
      try {
        await deleteTransactionDoc(uid, id);
        showToast('Transaction deleted.');
      } catch (err) {
        showToast(
          err instanceof Error
            ? err.message
            : 'Unable to delete transaction right now. Please try again.',
          'error'
        );
      } finally {
        deletingTxIdsRef.current.delete(id);
      }
    },
    [showToast]
  );

  const handleSaveGoal = useCallback(
    async (data: Omit<FinancialGoal, 'id'>, existingId?: string) => {
      const uid = latestUserRef.current?.uid;
      if (!uid) return;
      try {
        if (existingId) {
          await updateGoalDoc(uid, existingId, data);
          showToast('Goal updated.');
        } else {
          await createGoalDoc(uid, data);
          showToast('Savings goal created.');
        }
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Unable to save goal right now. Please try again.',
          'error'
        );
      }
    },
    [showToast]
  );

  const handleDeleteGoal = useCallback(
    async (id: string) => {
      const uid = latestUserRef.current?.uid;
      if (!uid) return;
      try {
        await deleteGoalDoc(uid, id);
        showToast('Goal removed.');
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Unable to remove goal right now. Please try again.',
          'error'
        );
      }
    },
    [showToast]
  );

  const handleContributeGoal = useCallback(
    async (id: string, delta: number) => {
      const uid = latestUserRef.current?.uid;
      if (!uid) return;
      const existing = latestGoalsRef.current.find((g) => g.id === id);
      if (!existing) return;
      try {
        await contributeGoalDoc(uid, id, existing.currentAmount + delta);
        showToast('Contribution added to goal.');
      } catch (err) {
        showToast(
          err instanceof Error
            ? err.message
            : 'Unable to update goal progress right now. Please try again.',
          'error'
        );
      }
    },
    [showToast]
  );

  const handleOpenGoalModal = useCallback(() => {
    setEditingGoal(null);
    setGoalModalOpen(true);
  }, []);

  const handleEditGoalModal = useCallback((goal: FinancialGoal) => {
    setEditingGoal(goal);
    setGoalModalOpen(true);
  }, []);

  const handleCloseGoalModal = useCallback(() => {
    setGoalModalOpen(false);
    setEditingGoal(null);
  }, []);

  const handleOpenBudgetModal = useCallback(() => {
    setBudgetModalOpen(true);
  }, []);

  const handleCloseBudgetModal = useCallback(() => {
    setBudgetModalOpen(false);
  }, []);

  const handleSaveBudget = useCallback(
    (budget: number) => {
      void updateSettings({ ...latestSettingsRef.current, monthlyBudget: budget });
      showToast('Monthly budget updated.');
    },
    [updateSettings, showToast]
  );

  const handleExportCSV = useCallback(
    (list: Transaction[] = latestTransactionsRef.current, label = 'all') => {
      if (list.length === 0) {
        showToast('No transactions available to export.');
        return;
      }
      exportTransactionsToCSV(list, `spendly-transactions-${label}.csv`);
      showToast(`Exported ${list.length} transaction${list.length === 1 ? '' : 's'} to CSV.`);
    },
    [showToast]
  );

  const handleExportAllCSV = useCallback(() => {
    handleExportCSV(latestTransactionsRef.current, 'all');
  }, [handleExportCSV]);

  const handleExportBackupCSV = useCallback(() => {
    handleExportCSV(latestTransactionsRef.current, 'backup');
  }, [handleExportCSV]);

  const handleClearAll = useCallback(async () => {
    const uid = latestUserRef.current?.uid;
    if (!uid) return;
    await clearUserCollections(uid);
    setSelectedMonth(getMonthKey(getTodayISO()));
    showToast('Account cleared. Ready for fresh entries.');
  }, [showToast]);

  const handleToggleDiscreetMode = useCallback((explicitNext?: boolean) => {
    const uid = latestUserRef.current?.uid;
    if (!uid) return;
    setDiscreetMode((prev) => {
      const next = typeof explicitNext === 'boolean' ? explicitNext : !prev;
      setCurrencyMasking(next);
      saveDiscreetModeOverride(uid, next);
      return next;
    });
  }, []);

  // Auth loading state (skipped immediately after an explicit sign-out reload)
  if (!authReady && !skipAuthSplash) {
    return (
      <div className="min-h-screen bg-[#F8F9F7] dark:bg-[#0E1210] flex flex-col items-center justify-center gap-4">
        <SpendlyLogo />
        <p className="text-xs font-medium text-[#647067] dark:text-[#96A399]">
          Loading your workspace...
        </p>
      </div>
    );
  }

  // Unauthenticated state
  if (!user) {
    return (
      <AuthScreen
        initialError={redirectAuthError}
        onClearInitialError={() => setRedirectAuthError(null)}
      />
    );
  }

  // Email/Password unverified gate
  if (!user.emailVerified) {
    return (
      <VerifyEmailScreen
        user={user}
        onVerified={() => setVerificationTick((t) => t + 1)}
      />
    );
  }

  // Inactivity Session Lock gate — unmounts all financial views until re-verified
  if (sessionLocked) {
    return (
      <SessionLockScreen
        user={user}
        initialError={redirectAuthError}
        onClearInitialError={() => setRedirectAuthError(null)}
        onUnlocked={() => {
          unlockSessionState(user.uid);
          setRedirectAuthError(null);
          setSessionLocked(false);
        }}
        onSignOut={() => void handleSignOut()}
      />
    );
  }

  // Offline / unreachable Firestore recovery screen
  if (offlineError) {
    return (
      <div className="min-h-screen bg-[#F8F9F7] dark:bg-[#0E1210] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-[#141A16] rounded-2xl border border-[#EAECE8] dark:border-[#232B25] p-6 space-y-4 shadow-xs">
          <div className="w-11 h-11 rounded-xl bg-[#FDF3E1] dark:bg-[#2A2213] flex items-center justify-center">
            <WifiOff className="w-5 h-5 text-[#D97706] dark:text-[#FBBF24]" />
          </div>
          <div>
            <h1 className="font-display text-lg font-bold text-[#181C19] dark:text-[#EDF2EE]">
              Unable to sync right now
            </h1>
            <p className="text-sm text-[#555F57] dark:text-[#A3B0A7] mt-1 leading-relaxed">
              {offlineError}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={() => {
                setOfflineError(null);
                setVerificationTick((t) => t + 1);
              }}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#144E2D] hover:bg-[#0E3A21] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Retry Connection</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="py-2.5 px-4 rounded-xl border border-[#E2E6E0] dark:border-[#2A342D] text-sm font-semibold text-[#181C19] dark:text-[#EDF2EE] hover:bg-[#F4F6F3] dark:hover:bg-[#1E2621] flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  let hasCachedOnboardingPending = false;
  let hasCachedReturningProfile = false;
  if (typeof window !== 'undefined') {
    try {
      hasCachedOnboardingPending =
        localStorage.getItem(`spendly_onboarding_pending_${user.uid}`) === '1';
      hasCachedReturningProfile =
        !hasCachedOnboardingPending &&
        Boolean(localStorage.getItem(`spendly_settings_cache_${user.uid}`));
    } catch {
      // Ignore storage errors
    }
  }

  const isOnboardingResolved = onboardingCheckedUid === user.uid;
  const showOnboardingScreen =
    onboardingPending || (!isOnboardingResolved && hasCachedOnboardingPending);

  // Hold dashboard mount until the initial profile check resolves for fresh sign-ins
  // so brand-new accounts go directly to OnboardingChoiceScreen without flashing the dashboard.
  if (!isOnboardingResolved && !hasCachedOnboardingPending && !hasCachedReturningProfile) {
    return (
      <div className="min-h-screen bg-[#F8F9F7] dark:bg-[#0E1210] flex flex-col items-center justify-center gap-4">
        <SpendlyLogo />
        <p className="text-xs font-medium text-[#647067] dark:text-[#96A399]">
          Preparing your workspace...
        </p>
      </div>
    );
  }

  // First-time onboarding choice for brand-new accounts
  if (showOnboardingScreen) {
    const onboardingName =
      settings.userName && settings.userName !== DEFAULT_SETTINGS.userName
        ? settings.userName
        : user.displayName || user.email?.split('@')[0] || 'there';

    const clearOnboardingFlag = () => {
      try {
        localStorage.removeItem(`spendly_onboarding_pending_${user.uid}`);
      } catch {
        // Ignore storage errors
      }
    };

    return (
      <OnboardingChoiceScreen
        userName={onboardingName}
        loadingSample={loadingSampleData}
        onStartFresh={() => {
          clearOnboardingFlag();
          setOnboardingPending(false);
          setOnboardingCheckedUid(user.uid);
          setSelectedMonth(getMonthKey(getTodayISO()));
          showToast('Account ready. Add your first transaction!');
        }}
        onTrySampleData={() => {
          void (async () => {
            setLoadingSampleData(true);
            try {
              await seedDemoDataForUser(user.uid);
              clearOnboardingFlag();
              setSelectedMonth('2026-11');
              setOnboardingPending(false);
              setOnboardingCheckedUid(user.uid);
              showToast('Sample data loaded. You can clear it anytime in Settings.');
            } catch (err) {
              showToast(
                err instanceof Error
                  ? err.message
                  : 'Unable to load sample data right now. Please try again.',
                'error'
              );
            } finally {
              setLoadingSampleData(false);
            }
          })();
        }}
      />
    );
  }

  const providerIds = user.providerData.map((p) => p.providerId);
  const hasPasswordProvider = providerIds.includes('password');
  const hasGoogleProvider = providerIds.includes('google.com');

  const handleDeleteAccount = async (reauthPassword?: string): Promise<void> => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      throw new Error('An active internet connection is required to permanently delete your account.');
    }

    // Step 1: Re-authenticate FIRST before deleting any user data
    try {
      if (reauthPassword && hasPasswordProvider) {
        if (!user.email) {
          throw new Error('Account email is unavailable for password verification.');
        }
        const cred = EmailAuthProvider.credential(user.email, reauthPassword);
        await reauthenticateWithCredential(user, cred);
      } else if (hasGoogleProvider) {
        prepareGoogleAccountSelector(googleProvider);
        await reauthenticateWithPopup(user, googleProvider);
      } else if (hasPasswordProvider) {
        throw new Error('Please enter your account password to verify your identity.');
      } else {
        throw new Error('Please sign out and sign in again before deleting your account.');
      }
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: string }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        throw new Error('Identity verification was cancelled. Your account was not deleted.');
      }
      if (code) {
        throw new Error(mapReauthError(err));
      }
      throw err instanceof Error
        ? err
        : new Error('Unable to verify your identity. Your account was not deleted.');
    }

    // Step 2: Delete all Firestore user data (transactions, goals, and profile doc) in safe batches
    await deleteAccountData(user.uid);

    // Step 3: Delete Firebase Authentication user ONLY after Firestore data wipe completes
    try {
      await deleteUser(user);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: string }).code)
          : '';
      throw new Error(
        code
          ? mapReauthError(err)
          : 'Your data was cleared, but your sign-in account could not be removed. Please try again.'
      );
    }

    // Step 4: Detach listeners, purge local storage, clear Firestore cache, and reload cleanly
    signingOutRef.current = true;
    try {
      detachActiveListeners();
      clearAllUserLocalStorage();
      markJustSignedOut();
      setTransactions([]);
      setGoals([]);
      setDiscreetMode(false);
      setCurrencyMasking(false);
      await Promise.race([
        clearLocalFirestoreCache(),
        new Promise<void>((resolve) => window.setTimeout(resolve, 1500)),
      ]);
    } finally {
      window.location.reload();
    }
  };

  return (
    <DiscreetModeContext.Provider value={discreetMode}>
    <div className="min-h-screen flex bg-[#F8F9F7] dark:bg-[#0E1210] text-[#181C19] dark:text-[#EDF2EE]">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenBudgetModal={handleOpenBudgetModal}
        monthlyBudget={settings.monthlyBudget}
        currency={settings.currency}
      />

      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        <Header
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSearchSubmit={handleSearchSubmit}
          userName={settings.userName}
          userEmail={user.email}
          userPhotoUrl={
            user.photoURL ||
            user.providerData?.find((p) => Boolean(p?.photoURL))?.photoURL ||
            null
          }
          theme={settings.theme}
          onToggleTheme={handleToggleTheme}
          discreetMode={discreetMode}
          onToggleDiscreetMode={handleToggleDiscreetMode}
          onNavigate={handleSelectTab}
          onSignOut={handleSignOut}
          notificationCount={unseenNotifications.length}
          hasWarningNotification={hasWarningNotification}
          isNotificationsActive={activeTab === 'notifications'}
          onToggleNotifications={handleToggleNotifications}
          showSearch={activeTab === 'dashboard' || activeTab === 'transactions'}
        />

        {showOfflineNotice && !isOnline && (
          <div
            role="status"
            aria-live="polite"
            className="fixed top-[62px] sm:top-[74px] left-3.5 right-3.5 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:max-w-lg z-40 pointer-events-none no-print animate-tab-enter"
          >
            <div className="bg-[#FDF3E1] dark:bg-[#231D11] border border-[#F2DCBA] dark:border-[#3A2E17] rounded-xl px-3.5 py-2.5 shadow-md flex items-center justify-center gap-2 text-xs font-medium text-[#8A4F08] dark:text-[#FCD34D]">
              <WifiOff className="w-3.5 h-3.5 shrink-0" />
              <span>
                Offline mode — changes save on this device and sync automatically when online.
              </span>
            </div>
          </div>
        )}

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-4 sm:py-6 max-w-[1360px] w-full mx-auto">
          {!firestoreReady ? (
            <div className="space-y-4 sm:space-y-6 animate-pulse">
              <div className="h-10 sm:h-12 w-56 sm:w-64 rounded-xl bg-[#EAECE8] dark:bg-[#1A221D]" />
              <div className="sm:hidden space-y-2.5">
                <div className="h-32 rounded-2xl bg-[#EAECE8] dark:bg-[#1A221D]" />
                <div className="grid grid-cols-3 gap-2">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="h-24 rounded-2xl bg-[#EAECE8] dark:bg-[#1A221D]" />
                  ))}
                </div>
              </div>
              <div className="hidden sm:grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-32 rounded-2xl bg-[#EAECE8] dark:bg-[#1A221D]"
                  />
                ))}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
                <div className="lg:col-span-8 h-52 sm:h-64 rounded-2xl bg-[#EAECE8] dark:bg-[#1A221D]" />
                <div className="lg:col-span-4 h-14 sm:h-64 rounded-2xl bg-[#EAECE8] dark:bg-[#1A221D]" />
              </div>
            </div>
          ) : (
            <div key={activeTab} className="animate-tab-enter">
              {activeTab === 'dashboard' && (
                <div className="space-y-3.5 sm:space-y-6">
                  {/* Mobile Welcome Header */}
                  <div className="sm:hidden min-w-0">
                    <h1 className="font-display text-[21px] font-bold tracking-tight text-[#181C19] dark:text-[#EDF2EE] leading-tight truncate">
                      Welcome back, {settings.userName}!
                    </h1>
                    <p className="text-[13px] text-[#647067] dark:text-[#96A399] mt-0.5">
                      Let&apos;s keep track of your finances.
                    </p>
                  </div>

                  {/* Desktop Welcome Header + Month Selector */}
                  <div className="hidden sm:flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h1 className="font-display text-[28px] font-bold tracking-tight text-[#181C19] dark:text-[#EDF2EE] leading-tight truncate">
                        Welcome back, {settings.userName}!
                      </h1>
                      <p className="text-[14px] text-[#647067] dark:text-[#96A399] mt-1">
                        Here&apos;s your spending summary for this month.
                      </p>
                    </div>

                    {/* Month Selector Dropdown */}
                    <div className="relative shrink-0" ref={monthMenuRef}>
                      <button
                        type="button"
                        onClick={() => setMonthMenuOpen((prev) => !prev)}
                        aria-haspopup="listbox"
                        aria-expanded={monthMenuOpen}
                        className="inline-flex items-center gap-2.5 h-10 px-4 rounded-xl bg-white dark:bg-[#151B17] border border-[#E2E6E0] dark:border-[#242D27] text-[13.5px] font-medium text-[#181C19] dark:text-[#EDF2EE] hover:bg-[#FAFBF9] dark:hover:bg-[#1B231E] transition-colors cursor-pointer whitespace-nowrap shadow-2xs"
                      >
                        <Calendar className="w-4 h-4 text-[#4A554D] dark:text-[#96A399]" />
                        <span>{formatMonthLabel(selectedMonth)}</span>
                        <ChevronDown className="w-4 h-4 text-[#6B756D]" />
                      </button>

                      {monthMenuOpen && (
                        <div
                          role="listbox"
                          aria-label="Select month"
                          className="absolute right-0 mt-2 w-52 bg-white dark:bg-[#161D18] rounded-xl border border-[#E5E8E3] dark:border-[#263029] shadow-lg py-1.5 z-30"
                        >
                          {availableMonths.map((monthKey) => {
                            const active = monthKey === selectedMonth;
                            return (
                              <button
                                key={monthKey}
                                type="button"
                                role="option"
                                aria-selected={active}
                                onClick={() => {
                                  setSelectedMonth(monthKey);
                                  setMonthMenuOpen(false);
                                }}
                                className={`w-full text-left px-4 py-2 text-sm transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-[#E7F1E9] dark:bg-[#1A3323] text-[#144E2D] dark:text-[#6EE7B7] font-semibold'
                                    : 'text-[#2D332F] dark:text-[#C5D1C8] hover:bg-[#F4F6F3] dark:hover:bg-[#1E2621]'
                                }`}
                              >
                                {formatMonthLabel(monthKey)}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Financial Summary Cards */}
                  <SummaryCards
                    metrics={monthMetrics}
                    currency={settings.currency}
                  />

                  {/* Quick Add Expense Bar */}
                  <QuickAddExpenseBar
                    currency={settings.currency}
                    defaultDate={defaultTxDate}
                    onQuickAdd={handleSaveTx}
                  />

                  {/* Middle Row: Spending Overview + Financial Insight */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-5 items-stretch">
                    <div className="lg:col-span-8">
                      <SpendingOverview
                        totalSpent={spendingBreakdown.totalSpent}
                        items={spendingBreakdown.items}
                        range={overviewRange}
                        onRangeChange={setOverviewRange}
                        currency={settings.currency}
                        onAddExpense={handleOpenExpense}
                      />
                    </div>
                    <div className="lg:col-span-4 flex">
                      <div className="w-full flex flex-col">
                        <InsightPanel
                          insight={financialInsight}
                          onViewDetails={handleViewAnalytics}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Bottom Row: Recent Transactions + Desktop Quick Actions */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-5 items-start">
                    <div className="lg:col-span-8">
                      <RecentTransactions
                        transactions={dashboardRecentTransactions}
                        currency={settings.currency}
                        onViewAll={handleViewTransactions}
                        onEdit={handleOpenEditTx}
                        onDelete={handleDeleteTx}
                        onAddFirst={handleOpenExpense}
                      />
                    </div>
                    <div className="hidden lg:block lg:col-span-4">
                      <QuickActions
                        onAddExpense={handleOpenExpense}
                        onAddIncome={handleOpenIncome}
                        onSetGoal={handleOpenGoalModal}
                        onExportData={handleExportAllCSV}
                      />
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'transactions' && (
                <TransactionsView
                  transactions={transactions}
                  currency={settings.currency}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  availableMonths={availableMonths}
                  onAddTransaction={handleOpenAddTx}
                  onEditTransaction={handleOpenEditTx}
                  onDeleteTransaction={handleDeleteTx}
                />
              )}

              {activeTab === 'analytics' && (
                <AnalyticsView
                  transactions={transactions}
                  selectedMonth={selectedMonth}
                  currency={settings.currency}
                  onAddTransaction={handleOpenExpense}
                />
              )}

              {activeTab === 'goals' && (
                <GoalsView
                  goals={goals}
                  currency={settings.currency}
                  monthlyBudget={settings.monthlyBudget}
                  currentMonthExpenses={monthMetrics.totalExpenses}
                  onOpenBudgetModal={handleOpenBudgetModal}
                  onAddGoal={handleOpenGoalModal}
                  onEditGoal={handleEditGoalModal}
                  onDeleteGoal={handleDeleteGoal}
                  onContributeGoal={handleContributeGoal}
                />
              )}

              {activeTab === 'reports' && (
                <ReportsView
                  transactions={transactions}
                  selectedMonth={selectedMonth}
                  availableMonths={availableMonths}
                  onSelectMonth={setSelectedMonth}
                  currency={settings.currency}
                  onExportMonthCSV={handleExportCSV}
                  onExportAllCSV={handleExportAllCSV}
                />
              )}

              {activeTab === 'notifications' && (
                <NotificationsView
                  notifications={visibleNotifications}
                  dismissedCount={dismissedNotifCount}
                  onDismiss={handleDismissNotification}
                  onClearAll={handleClearAllNotifications}
                  onRestore={handleRestoreNotifications}
                  onBack={handleReturnFromNotifications}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsView
                  settings={settings}
                  userUid={user.uid}
                  userEmail={user.email}
                  userPhotoUrl={
                    user.photoURL ||
                    user.providerData?.find((p) => Boolean(p?.photoURL))?.photoURL ||
                    null
                  }
                  hasPasswordProvider={hasPasswordProvider}
                  hasGoogleProvider={hasGoogleProvider}
                  discreetMode={discreetMode}
                  currentMonthExpenses={monthMetrics.totalExpenses}
                  transactionCount={transactions.length}
                  activeSection={settingsSection}
                  onSelectSection={handleSelectSettingsSection}
                  onBackSection={handleBackFromSettingsSection}
                  onUpdateSettings={updateSettings}
                  onToggleDiscreetMode={handleToggleDiscreetMode}
                  onExportCSV={handleExportBackupCSV}
                  onClearAllData={handleClearAll}
                  onDeleteAccount={handleDeleteAccount}
                  onSignOut={handleSignOut}
                />
              )}
            </div>
          )}
        </main>
      </div>

      {/* Modals */}
      <TransactionModal
        isOpen={txModalOpen}
        initialType={txModalType}
        editingTransaction={editingTx}
        defaultDate={defaultTxDate}
        onClose={handleCloseTxModal}
        onSave={handleSaveTx}
      />

      <GoalModal
        isOpen={goalModalOpen}
        editingGoal={editingGoal}
        onClose={handleCloseGoalModal}
        onSave={handleSaveGoal}
      />

      <BudgetModal
        isOpen={budgetModalOpen}
        currentBudget={settings.monthlyBudget}
        currentMonthExpenses={monthMetrics.totalExpenses}
        currency={settings.currency}
        onClose={handleCloseBudgetModal}
        onSave={handleSaveBudget}
      />

      {/* Google Pay Style Animated Transaction Confirmation */}
      <TransactionSuccessOverlay
        receipt={txReceipt}
        currency={settings.currency}
        isOnline={isOnline}
        onDone={handleTransactionReceiptDone}
      />

      {/* Mobile Floating Quick Add Button (outside animated container so fixed positioning stays anchored to viewport) */}
      {firestoreReady && activeTab === 'dashboard' && (
        <button
          type="button"
          onClick={handleOpenExpense}
          aria-label="Add Transaction"
          className="lg:hidden fixed right-4 bottom-[calc(72px+env(safe-area-inset-bottom))] z-20 w-[52px] h-[52px] rounded-full bg-[#144E2D] hover:bg-[#0E3A21] dark:bg-[#1E6B3F] text-white shadow-lg flex items-center justify-center active:scale-95 transition-transform cursor-pointer touch-manipulation no-print"
        >
          <Plus className="w-6 h-6" />
        </button>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role={toastMessage.tone === 'error' ? 'alert' : 'status'}
          aria-live={toastMessage.tone === 'error' ? 'assertive' : 'polite'}
          className={`fixed bottom-[68px] lg:bottom-6 left-3.5 right-3.5 sm:left-auto sm:right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl text-white text-xs sm:text-sm font-medium shadow-lg no-print ${
            toastMessage.tone === 'error' ? 'bg-[#B91C1C]' : 'bg-[#144E2D]'
          }`}
        >
          {toastMessage.tone === 'error' ? (
            <AlertCircle className="w-4 h-4 text-[#FCA5A5] shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
          )}
          <span>{toastMessage.text}</span>
        </div>
      )}
    </div>
    </DiscreetModeContext.Provider>
  );
}
