export type TransactionType = 'income' | 'expense';

export type ExpenseCategory =
  | 'Food & Dining'
  | 'Groceries'
  | 'Travel'
  | 'Shopping'
  | 'Education'
  | 'Bills'
  | 'Healthcare'
  | 'Entertainment'
  | 'Personal'
  | 'Other';

export type IncomeCategory =
  | 'Salary'
  | 'Freelance'
  | 'Business'
  | 'Pocket Money'
  | 'Investments'
  | 'Other';

export type Category = ExpenseCategory | IncomeCategory;

export type PaymentMethod =
  | 'Cash'
  | 'UPI'
  | 'Credit Card'
  | 'Debit Card'
  | 'Bank Transfer'
  | 'Other';

export interface Transaction {
  id: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: Category;
  date: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  notes?: string;
  createdAt: number;
}

export interface FinancialGoal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string; // YYYY-MM-DD
  category: string;
}

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';
export type ThemeMode = 'light' | 'dark';

export interface AppSettings {
  userName: string;
  currency: CurrencyCode;
  theme: ThemeMode;
  monthlyBudget: number;
}

export type NavTab =
  | 'dashboard'
  | 'transactions'
  | 'analytics'
  | 'goals'
  | 'reports'
  | 'notifications'
  | 'settings';

export type OverviewRange = 'this_month' | 'last_month' | 'last_3_months';

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Food & Dining',
  'Groceries',
  'Travel',
  'Shopping',
  'Education',
  'Bills',
  'Healthcare',
  'Entertainment',
  'Personal',
  'Other',
];

export const INCOME_CATEGORIES: IncomeCategory[] = [
  'Salary',
  'Freelance',
  'Business',
  'Pocket Money',
  'Investments',
  'Other',
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'UPI',
  'Credit Card',
  'Debit Card',
  'Bank Transfer',
  'Cash',
  'Other',
];
