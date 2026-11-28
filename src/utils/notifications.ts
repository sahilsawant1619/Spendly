import { CurrencyCode, FinancialGoal, Transaction } from '../types/finance';
import { formatCurrency, formatMonthLabel, getTodayISO } from './finance';

export interface NotificationPrefs {
  budgetAlerts: boolean;
  alertThreshold: number;
  dailyReminder: boolean;
  reminderTime: string;
  goalAlerts: boolean;
  monthlyDigest: boolean;
}

export interface AppNotification {
  id: string;
  title: string;
  detail: string;
  tone: 'good' | 'warn' | 'info';
  category: 'budget' | 'reminder' | 'goal' | 'summary' | 'sync';
}

export const NOTIF_STORAGE_KEY = 'spendly_notification_prefs';
export const DISMISSED_NOTIFS_KEY = 'spendly_dismissed_notifications';
export const SEEN_NOTIFS_KEY = 'spendly_seen_notifications';
export const NOTIF_PREFS_EVENT = 'spendly:notif-prefs-changed';

export const DEFAULT_NOTIF_PREFS: NotificationPrefs = {
  budgetAlerts: true,
  alertThreshold: 80,
  dailyReminder: false,
  reminderTime: '20:00',
  goalAlerts: true,
  monthlyDigest: true,
};

export function loadNotifPrefs(): NotificationPrefs {
  try {
    const raw = localStorage.getItem(NOTIF_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<NotificationPrefs>;
      return {
        budgetAlerts: parsed.budgetAlerts ?? DEFAULT_NOTIF_PREFS.budgetAlerts,
        alertThreshold:
          parsed.alertThreshold === 75 ||
          parsed.alertThreshold === 80 ||
          parsed.alertThreshold === 90
            ? parsed.alertThreshold
            : DEFAULT_NOTIF_PREFS.alertThreshold,
        dailyReminder: parsed.dailyReminder ?? DEFAULT_NOTIF_PREFS.dailyReminder,
        reminderTime:
          typeof parsed.reminderTime === 'string' && /^\d{2}:\d{2}$/.test(parsed.reminderTime)
            ? parsed.reminderTime
            : DEFAULT_NOTIF_PREFS.reminderTime,
        goalAlerts: parsed.goalAlerts ?? DEFAULT_NOTIF_PREFS.goalAlerts,
        monthlyDigest: parsed.monthlyDigest ?? DEFAULT_NOTIF_PREFS.monthlyDigest,
      };
    }
  } catch {
    // Ignore storage errors
  }
  return { ...DEFAULT_NOTIF_PREFS };
}

export function saveNotifPrefs(next: NotificationPrefs): void {
  try {
    localStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<NotificationPrefs>(NOTIF_PREFS_EVENT, { detail: next }));
  }
}

export function loadDismissedNotificationIds(): string[] {
  try {
    const raw = localStorage.getItem(DISMISSED_NOTIFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter((item): item is string => typeof item === 'string');
      }
    }
  } catch {
    // Ignore storage errors
  }
  return [];
}

export function saveDismissedNotificationIds(ids: string[]): void {
  try {
    localStorage.setItem(DISMISSED_NOTIFS_KEY, JSON.stringify(ids.slice(-100)));
  } catch {
    // Ignore storage errors
  }
}

export function loadSeenNotificationIds(): string[] {
  try {
    const raw = localStorage.getItem(SEEN_NOTIFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter((item): item is string => typeof item === 'string');
      }
    }
  } catch {
    // Ignore storage errors
  }
  return [];
}

export function saveSeenNotificationIds(ids: string[]): void {
  try {
    localStorage.setItem(SEEN_NOTIFS_KEY, JSON.stringify(ids.slice(-150)));
  } catch {
    // Ignore storage errors
  }
}

function formatTime12Hour(hhmm: string): string {
  const [hRaw, mRaw] = hhmm.split(':');
  const h = Number(hRaw);
  const m = Number(mRaw);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

function getDaysUntil(isoDate: string, now: Date): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const [y, m, d] = isoDate.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.ceil((target.getTime() - startOfToday.getTime()) / (1000 * 60 * 60 * 24));
}

export interface BuildNotificationsInput {
  prefs: NotificationPrefs;
  monthlyBudget: number;
  currentMonthExpenses: number;
  currentMonthIncome: number;
  selectedMonth: string;
  currency: CurrencyCode;
  transactions: Transaction[];
  goals: FinancialGoal[];
  now?: Date;
}

export function buildNotifications({
  prefs,
  monthlyBudget,
  currentMonthExpenses,
  currentMonthIncome,
  selectedMonth,
  currency,
  transactions,
  goals,
  now = new Date(),
}: BuildNotificationsInput): AppNotification[] {
  const list: AppNotification[] = [];

  // 1. Budget Spending Warnings (controlled by prefs.budgetAlerts & prefs.alertThreshold)
  if (prefs.budgetAlerts) {
    if (monthlyBudget > 0) {
      const pctUsed = Math.round((currentMonthExpenses / monthlyBudget) * 100);
      if (currentMonthExpenses > monthlyBudget) {
        list.push({
          id: `budget-over-${selectedMonth}`,
          title: 'Monthly budget exceeded',
          detail: `Spent ${formatCurrency(currentMonthExpenses, currency)} of ${formatCurrency(monthlyBudget, currency)} limit (${pctUsed}%).`,
          tone: 'warn',
          category: 'budget',
        });
      } else if (pctUsed >= prefs.alertThreshold) {
        list.push({
          id: `budget-near-${selectedMonth}-${prefs.alertThreshold}`,
          title: 'Approaching monthly budget',
          detail: `${pctUsed}% of your ${formatCurrency(monthlyBudget, currency)} budget used (alert at ${prefs.alertThreshold}%).`,
          tone: 'warn',
          category: 'budget',
        });
      } else {
        list.push({
          id: `budget-ok-${selectedMonth}`,
          title: 'Budget on track',
          detail: `${formatCurrency(monthlyBudget - currentMonthExpenses, currency)} left in your monthly budget.`,
          tone: 'good',
          category: 'budget',
        });
      }
    } else {
      list.push({
        id: 'budget-unset',
        title: 'No monthly budget set',
        detail: 'Set a monthly spending limit in Goals or Settings to track warnings.',
        tone: 'info',
        category: 'budget',
      });
    }
  }

  // 2. Daily Logging Reminder (controlled by prefs.dailyReminder & prefs.reminderTime)
  if (prefs.dailyReminder) {
    const todayISO = getTodayISO();
    const todayCount = transactions.filter((t) => t.date === todayISO).length;
    const [remH, remM] = prefs.reminderTime.split(':').map(Number);
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const reminderMinutes = (Number.isNaN(remH) ? 20 : remH) * 60 + (Number.isNaN(remM) ? 0 : remM);
    const formattedTime = formatTime12Hour(prefs.reminderTime);

    if (todayCount === 0 && currentMinutes >= reminderMinutes) {
      list.push({
        id: `daily-due-${todayISO}-${prefs.reminderTime}`,
        title: 'Daily logging reminder',
        detail: `No transactions logged today yet. Reminder set for ${formattedTime}.`,
        tone: 'warn',
        category: 'reminder',
      });
    } else if (todayCount > 0) {
      list.push({
        id: `daily-logged-${todayISO}`,
        title: 'Today’s expenses logged',
        detail: `${todayCount} ${todayCount === 1 ? 'entry' : 'entries'} recorded today · daily reminder at ${formattedTime}.`,
        tone: 'good',
        category: 'reminder',
      });
    } else {
      list.push({
        id: `daily-scheduled-${todayISO}-${prefs.reminderTime}`,
        title: 'Daily reminder active',
        detail: `Scheduled for ${formattedTime} if you haven’t logged expenses today.`,
        tone: 'info',
        category: 'reminder',
      });
    }
  }

  // 3. Goal Milestone Updates (controlled by prefs.goalAlerts)
  if (prefs.goalAlerts) {
    for (const goal of goals) {
      if (goal.targetAmount <= 0) continue;
      const pct = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));
      const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);

      if (goal.currentAmount >= goal.targetAmount) {
        list.push({
          id: `goal-complete-${goal.id}`,
          title: `Goal achieved: ${goal.title}`,
          detail: `Reached your ${formatCurrency(goal.targetAmount, currency)} savings target.`,
          tone: 'good',
          category: 'goal',
        });
      } else {
        const daysLeft = getDaysUntil(goal.deadline, now);
        if (daysLeft !== null && daysLeft >= 0 && daysLeft <= 14) {
          list.push({
            id: `goal-deadline-${goal.id}-${goal.deadline}`,
            title: `Goal deadline soon: ${goal.title}`,
            detail:
              daysLeft === 0
                ? `Target date is today with ${formatCurrency(remaining, currency)} remaining.`
                : `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left · ${formatCurrency(remaining, currency)} remaining.`,
            tone: 'warn',
            category: 'goal',
          });
        } else if (pct >= 75) {
          list.push({
            id: `goal-milestone-${goal.id}-${Math.floor(pct / 10) * 10}`,
            title: `Milestone reached: ${goal.title}`,
            detail: `${pct}% funded — ${formatCurrency(remaining, currency)} left to reach your target.`,
            tone: 'good',
            category: 'goal',
          });
        }
      }
    }
  }

  // 4. Monthly Summary Notice (controlled by prefs.monthlyDigest)
  if (prefs.monthlyDigest) {
    const netSavings = currentMonthIncome - currentMonthExpenses;
    const savingsRate =
      currentMonthIncome > 0 ? Math.round((netSavings / currentMonthIncome) * 100) : 0;
    list.push({
      id: `monthly-digest-${selectedMonth}`,
      title: `Monthly summary · ${formatMonthLabel(selectedMonth)}`,
      detail: `${formatCurrency(currentMonthIncome, currency)} income, ${formatCurrency(currentMonthExpenses, currency)} spent (${savingsRate}% saved).`,
      tone: 'info',
      category: 'summary',
    });
  }

  // 5. Cloud Sync Notice
  list.push({
    id: 'cloud-sync-active',
    title: 'Cloud Firestore Sync Active',
    detail: 'All data synced automatically to your private account.',
    tone: 'good',
    category: 'sync',
  });

  return list;
}
