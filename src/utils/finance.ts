import {
  CurrencyCode,
  OverviewRange,
  Transaction,
} from '../types/finance';
import { getCategoryMeta } from './categories';

const CURRENCY_CONFIG: Record<CurrencyCode, { symbol: string; locale: string }> = {
  INR: { symbol: '₹', locale: 'en-IN' },
  USD: { symbol: '$', locale: 'en-US' },
  EUR: { symbol: '€', locale: 'de-DE' },
  GBP: { symbol: '£', locale: 'en-GB' },
};

let currencyMasked = false;

export function setCurrencyMasking(masked: boolean): void {
  currencyMasked = masked;
}

export function isCurrencyMasked(): boolean {
  return currencyMasked;
}

export function formatCurrency(amount: number, currency: CurrencyCode = 'INR'): string {
  const { symbol, locale } = CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.INR;
  if (currencyMasked) {
    return `${symbol}••••`;
  }
  const abs = Math.abs(Math.round(amount));
  const formatted = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 0,
  }).format(abs);
  return amount < 0 ? `-${symbol}${formatted}` : `${symbol}${formatted}`;
}

export function formatSignedCurrency(
  amount: number,
  type: 'income' | 'expense',
  currency: CurrencyCode = 'INR'
): string {
  const { symbol, locale } = CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.INR;
  if (currencyMasked) {
    return type === 'income' ? `+${symbol}••••` : `-${symbol}••••`;
  }
  const formatted = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 0,
  }).format(Math.abs(Math.round(amount)));
  return type === 'income' ? `+${symbol}${formatted}` : `-${symbol}${formatted}`;
}

export function formatShortDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortMonthDay(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7); // YYYY-MM
}

export function getPreviousMonthKey(monthKey: string, offset = 1): string {
  const [y, m] = monthKey.split('-').map(Number);
  const date = new Date(y, m - 1 - offset, 1);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  const date = new Date(y, m - 1, 1);
  return date.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export function formatMonthShortYear(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  const date = new Date(y, m - 1, 1);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
  });
}

export function formatShortMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  const date = new Date(y, m - 1, 1);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    year: '2-digit',
  });
}

export function getAvailableMonths(transactions: Transaction[]): string[] {
  const set = new Set<string>();
  set.add('2026-11'); // Current workspace baseline month
  const now = new Date();
  const currentKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  set.add(currentKey);

  for (const tx of transactions) {
    if (tx.date && tx.date.length >= 7) {
      set.add(getMonthKey(tx.date));
    }
  }
  return Array.from(set).sort((a, b) => b.localeCompare(a));
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface MonthMetrics {
  totalBalance: number;
  totalExpenses: number;
  totalIncome: number;
  savings: number;
  prevExpenses: number;
  prevIncome: number;
  prevBalance: number;
  prevSavings: number;
  balanceDeltaPct: number | null;
  expensesDeltaPct: number | null;
  incomeDeltaPct: number | null;
  savingsDeltaPct: number | null;
  balanceSparkline: number[];
  expensesSparkline: number[];
  incomeSparkline: number[];
  savingsSparkline: number[];
}

function calcDeltaPct(current: number, previous: number): number | null {
  if (previous === 0) {
    return current === 0 ? 0 : null;
  }
  return Math.round(((current - previous) / Math.abs(previous)) * 100);
}

function buildDailySparkline(
  transactions: Transaction[],
  monthKey: string,
  extractor: (txsInBucket: Transaction[]) => number,
  cumulative = false,
  startingValue = 0
): number[] {
  const monthTxs = transactions.filter((t) => getMonthKey(t.date) === monthKey);
  if (monthTxs.length === 0) {
    return [0, 0, 0, 0, 0, 0];
  }
  // 6 buckets across days of the month (1-5, 6-10, 11-15, 16-20, 21-25, 26-31)
  const buckets: Transaction[][] = [[], [], [], [], [], []];
  for (const tx of monthTxs) {
    const day = Number(tx.date.slice(8, 10)) || 1;
    const idx = Math.min(5, Math.floor((day - 1) / 5));
    buckets[idx].push(tx);
  }
  let running = startingValue;
  return buckets.map((bucket) => {
    const val = extractor(bucket);
    if (cumulative) {
      running += val;
      return running;
    }
    return val;
  });
}

export function calculateMonthMetrics(
  transactions: Transaction[],
  selectedMonth: string
): MonthMetrics {
  const prevMonth = getPreviousMonthKey(selectedMonth, 1);

  const monthTxs = transactions.filter((t) => getMonthKey(t.date) === selectedMonth);
  const prevTxs = transactions.filter((t) => getMonthKey(t.date) === prevMonth);

  const totalIncome = monthTxs
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = monthTxs
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);
  const savings = totalIncome - totalExpenses;

  const prevIncome = prevTxs
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const prevExpenses = prevTxs
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);
  const prevSavings = prevIncome - prevExpenses;

  // Cumulative balance up through end of selectedMonth
  const upToMonthTxs = transactions.filter((t) => getMonthKey(t.date) <= selectedMonth);
  const totalBalance = upToMonthTxs.reduce(
    (sum, t) => (t.type === 'income' ? sum + t.amount : sum - t.amount),
    0
  );

  // Cumulative balance up through end of prevMonth
  const upToPrevMonthTxs = transactions.filter((t) => getMonthKey(t.date) <= prevMonth);
  const prevBalance = upToPrevMonthTxs.reduce(
    (sum, t) => (t.type === 'income' ? sum + t.amount : sum - t.amount),
    0
  );

  const balanceSparkline = buildDailySparkline(
    transactions,
    selectedMonth,
    (b) => b.reduce((s, t) => (t.type === 'income' ? s + t.amount : s - t.amount), 0),
    true,
    prevBalance
  );

  const expensesSparkline = buildDailySparkline(
    transactions,
    selectedMonth,
    (b) => b.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
    false
  );

  const incomeSparkline = buildDailySparkline(
    transactions,
    selectedMonth,
    (b) => b.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0),
    false
  );

  const savingsSparkline = buildDailySparkline(
    transactions,
    selectedMonth,
    (b) => b.reduce((s, t) => (t.type === 'income' ? s + t.amount : s - t.amount), 0),
    true,
    0
  );

  return {
    totalBalance,
    totalExpenses,
    totalIncome,
    savings,
    prevExpenses,
    prevIncome,
    prevBalance,
    prevSavings,
    balanceDeltaPct: calcDeltaPct(totalBalance, prevBalance),
    expensesDeltaPct: calcDeltaPct(totalExpenses, prevExpenses),
    incomeDeltaPct: calcDeltaPct(totalIncome, prevIncome),
    savingsDeltaPct: calcDeltaPct(savings, prevSavings),
    balanceSparkline,
    expensesSparkline,
    incomeSparkline,
    savingsSparkline,
  };
}

export interface CategoryBreakdownItem {
  category: string;
  label: string;
  amount: number;
  percentage: number;
  color: string;
}

export function calculateCategoryBreakdown(
  transactions: Transaction[],
  selectedMonth: string,
  range: OverviewRange,
  maxSlices = 5
): { totalSpent: number; items: CategoryBreakdownItem[]; allItems: CategoryBreakdownItem[] } {
  let targetMonths: string[] = [];
  if (range === 'this_month') {
    targetMonths = [selectedMonth];
  } else if (range === 'last_month') {
    targetMonths = [getPreviousMonthKey(selectedMonth, 1)];
  } else {
    targetMonths = [
      selectedMonth,
      getPreviousMonthKey(selectedMonth, 1),
      getPreviousMonthKey(selectedMonth, 2),
    ];
  }

  const expenses = transactions.filter(
    (t) => t.type === 'expense' && targetMonths.includes(getMonthKey(t.date))
  );

  const totalSpent = expenses.reduce((sum, t) => sum + t.amount, 0);
  if (totalSpent === 0) {
    return { totalSpent: 0, items: [], allItems: [] };
  }

  const byCategory = new Map<string, number>();
  for (const tx of expenses) {
    byCategory.set(tx.category, (byCategory.get(tx.category) || 0) + tx.amount);
  }

  const sorted = Array.from(byCategory.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([category, amount]) => {
      const meta = getCategoryMeta(category as Transaction['category']);
      return {
        category,
        label: meta.shortLabel,
        amount,
        percentage: Math.round((amount / totalSpent) * 100),
        color: meta.color,
      };
    });

  if (sorted.length <= maxSlices) {
    return { totalSpent, items: sorted, allItems: sorted };
  }

  // Group remaining slices beyond top (maxSlices - 1) into a single "Other" bucket,
  // merging any existing "Other" category so keys and legend entries stay unique.
  const named = sorted.filter((item) => item.category !== 'Other');
  const existingOther = sorted.find((item) => item.category === 'Other');
  const top = named.slice(0, maxSlices - 1);
  const rest = named.slice(maxSlices - 1);
  const otherAmount =
    rest.reduce((s, item) => s + item.amount, 0) + (existingOther?.amount ?? 0);
  const topPctSum = top.reduce((s, item) => s + item.percentage, 0);
  const otherPct = Math.max(1, 100 - topPctSum);

  const items: CategoryBreakdownItem[] = [
    ...top,
    {
      category: 'Other',
      label: 'Other',
      amount: otherAmount,
      percentage: otherPct,
      color: '#B8BDB7',
    },
  ];

  return { totalSpent, items, allItems: sorted };
}

export interface FinancialInsight {
  headline: string;
  description: string;
  isPositive: boolean;
}

export function calculateFinancialInsight(
  metrics: MonthMetrics,
  monthlyBudget: number,
  currency: CurrencyCode
): FinancialInsight {
  const { totalExpenses, prevExpenses, totalIncome, savings } = metrics;

  if (totalExpenses === 0 && totalIncome === 0) {
    return {
      headline: 'Ready when you are!',
      description: 'Add your first income or expense to unlock live spending insights.',
      isPositive: true,
    };
  }

  if (prevExpenses > 0) {
    const diffPct = Math.round(((prevExpenses - totalExpenses) / prevExpenses) * 100);
    if (diffPct > 0) {
      return {
        headline: "You're on track!",
        description: `Your spending is ${diffPct}% less than last month.`,
        isPositive: true,
      };
    }
    if (diffPct < 0) {
      const increase = Math.abs(diffPct);
      return {
        headline: 'Spending ticked up',
        description: `Your spending is ${increase}% higher than last month.`,
        isPositive: false,
      };
    }
    return {
      headline: 'Steady pace!',
      description: 'Your spending matches last month almost to the rupee.',
      isPositive: true,
    };
  }

  if (monthlyBudget > 0) {
    if (totalExpenses <= monthlyBudget) {
      const remaining = monthlyBudget - totalExpenses;
      return {
        headline: "You're on track!",
        description: `${formatCurrency(remaining, currency)} remaining under your monthly budget.`,
        isPositive: true,
      };
    }
    const over = totalExpenses - monthlyBudget;
    return {
      headline: 'Over monthly budget',
      description: `You have exceeded your budget by ${formatCurrency(over, currency)}.`,
      isPositive: false,
    };
  }

  if (savings >= 0) {
    return {
      headline: 'Positive cash flow!',
      description: `You saved ${formatCurrency(savings, currency)} this month.`,
      isPositive: true,
    };
  }

  return {
    headline: 'Watch expenses',
    description: `Expenses exceed income by ${formatCurrency(Math.abs(savings), currency)}.`,
    isPositive: false,
  };
}

const DANGEROUS_CSV_PREFIX_RE = /^(?:[\t\r]|[\s\u0000-\u001F]*[=+\-@])/;

export function escapeCsvCell(value: string | number | undefined): string {
  if (value === undefined || value === null) return '';

  // Keep legitimate numeric fields unquoted and numeric for Excel / LibreOffice
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : '0';
  }

  let str = String(value);

  // Neutralize spreadsheet formula injection (=, +, -, @, tab, CR, or whitespace-prefixed formulas)
  if (DANGEROUS_CSV_PREFIX_RE.test(str)) {
    str = `'${str}`;
  }

  if (/[",\n\r\t]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildTransactionsCSV(transactions: Transaction[]): string {
  const headers = ['Title', 'Amount', 'Type', 'Category', 'Date', 'Payment Method', 'Notes'];
  const sorted = [...transactions].sort((a, b) => b.date.localeCompare(a.date));
  const rows = sorted.map((t) =>
    [
      escapeCsvCell(t.title),
      escapeCsvCell(t.amount),
      escapeCsvCell(t.type === 'income' ? 'Income' : 'Expense'),
      escapeCsvCell(t.category),
      escapeCsvCell(t.date),
      escapeCsvCell(t.paymentMethod),
      escapeCsvCell(t.notes || ''),
    ].join(',')
  );

  return '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
}

function sanitizeCsvFilename(filename: string): string {
  const cleaned = filename.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^\.+/, '');
  if (!cleaned) return 'spendly-transactions.csv';
  return cleaned.toLowerCase().endsWith('.csv') ? cleaned : `${cleaned}.csv`;
}

export function exportTransactionsToCSV(
  transactions: Transaction[],
  filename = 'spendly-transactions.csv'
): void {
  const csvContent = buildTransactionsCSV(transactions);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', sanitizeCsvFilename(filename));
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
