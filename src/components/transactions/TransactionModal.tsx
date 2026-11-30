import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Calculator, Delete, X } from 'lucide-react';
import {
  Category,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  PaymentMethod,
  Transaction,
  TransactionType,
} from '../../types/finance';
import { getTodayISO } from '../../utils/finance';
import { unlockTransactionAudio } from '../../utils/sound';

type ModalTab = TransactionType | 'calculator';

interface CalcToken {
  kind: 'num' | 'op';
  value: number;
  isPercent?: boolean;
  op?: '+' | '-' | '*' | '/';
}

function evaluateCalcExpression(rawExpr: string): { value: number | null; error?: string } {
  let expr = rawExpr.trim();
  if (!expr) return { value: 0 };

  // Forgivingly strip trailing operator or decimal point when evaluating
  while (expr.length > 0 && /[+\-*/.]$/.test(expr)) {
    expr = expr.slice(0, -1);
  }
  if (!expr) return { value: 0 };

  const tokens: CalcToken[] = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];
    if (
      (ch >= '0' && ch <= '9') ||
      ch === '.' ||
      (ch === '-' && (tokens.length === 0 || tokens[tokens.length - 1].kind === 'op'))
    ) {
      let numStr = ch;
      i += 1;
      while (i < expr.length && ((expr[i] >= '0' && expr[i] <= '9') || expr[i] === '.')) {
        numStr += expr[i];
        i += 1;
      }
      let isPercent = false;
      if (i < expr.length && expr[i] === '%') {
        isPercent = true;
        i += 1;
      }
      const parsed = Number(numStr);
      if (!Number.isFinite(parsed)) {
        return { value: null, error: 'Invalid number' };
      }
      tokens.push({ kind: 'num', value: parsed, isPercent });
    } else if (ch === '+' || ch === '-' || ch === '*' || ch === '/') {
      tokens.push({ kind: 'op', value: 0, op: ch });
      i += 1;
    } else {
      return { value: null, error: 'Invalid expression' };
    }
  }

  if (tokens.length === 0) return { value: 0 };

  // Handle single number with %
  if (tokens.length === 1 && tokens[0].kind === 'num') {
    const v = tokens[0].isPercent ? tokens[0].value / 100 : tokens[0].value;
    return { value: Number(v.toPrecision(12)) };
  }

  // Pass 1: resolve * and / (precedence over + and -)
  const reduced: CalcToken[] = [];
  let idx = 0;
  while (idx < tokens.length) {
    const curr = tokens[idx];
    if (curr.kind === 'op' && (curr.op === '*' || curr.op === '/')) {
      const left = reduced.pop();
      const right = tokens[idx + 1];
      if (!left || left.kind !== 'num' || !right || right.kind !== 'num') {
        return { value: null, error: 'Invalid expression' };
      }
      const leftVal = left.isPercent ? left.value / 100 : left.value;
      const rightVal = right.isPercent ? right.value / 100 : right.value;
      if (curr.op === '/' && rightVal === 0) {
        return { value: null, error: 'Cannot divide by zero' };
      }
      const res = curr.op === '*' ? leftVal * rightVal : leftVal / rightVal;
      reduced.push({ kind: 'num', value: res, isPercent: false });
      idx += 2;
    } else {
      reduced.push(curr);
      idx += 1;
    }
  }

  // Pass 2: resolve + and - left-to-right (supporting A + B% = A + A*(B/100))
  const first = reduced[0];
  if (!first || first.kind !== 'num') {
    return { value: null, error: 'Invalid expression' };
  }
  let acc = first.isPercent ? first.value / 100 : first.value;

  for (let j = 1; j < reduced.length; j += 2) {
    const opTok = reduced[j];
    const rightTok = reduced[j + 1];
    if (!opTok || opTok.kind !== 'op' || !rightTok || rightTok.kind !== 'num') {
      return { value: null, error: 'Invalid expression' };
    }
    const rightVal = rightTok.isPercent ? acc * (rightTok.value / 100) : rightTok.value;
    acc = opTok.op === '+' ? acc + rightVal : acc - rightVal;
  }

  if (!Number.isFinite(acc)) {
    return { value: null, error: 'Invalid result' };
  }

  return { value: Number(acc.toPrecision(12)) };
}

function formatCalcDisplay(expr: string): string {
  return expr
    .replace(/\*/g, ' × ')
    .replace(/\//g, ' ÷ ')
    .replace(/\+/g, ' + ')
    .replace(/(?!^)-/g, ' − ');
}

interface TransactionModalProps {
  isOpen: boolean;
  initialType?: TransactionType;
  editingTransaction?: Transaction | null;
  defaultDate?: string;
  onClose: () => void;
  onSave: (data: Omit<Transaction, 'id' | 'createdAt'>, existingId?: string) => void | Promise<void>;
}

const TransactionModalContent: React.FC<Omit<TransactionModalProps, 'isOpen'>> = ({
  initialType = 'expense',
  editingTransaction,
  defaultDate,
  onClose,
  onSave,
}) => {
  const [activeTab, setActiveTab] = useState<ModalTab>(() =>
    editingTransaction ? editingTransaction.type : initialType
  );
  const [type, setType] = useState<TransactionType>(() =>
    editingTransaction ? editingTransaction.type : initialType
  );
  const [title, setTitle] = useState(() => editingTransaction?.title ?? '');
  const [amount, setAmount] = useState(() =>
    editingTransaction ? String(editingTransaction.amount) : ''
  );
  const [category, setCategory] = useState<Category>(() =>
    editingTransaction
      ? editingTransaction.category
      : initialType === 'income'
      ? 'Salary'
      : 'Food & Dining'
  );
  const [date, setDate] = useState(
    () => editingTransaction?.date ?? (defaultDate || getTodayISO())
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(() =>
    editingTransaction
      ? editingTransaction.paymentMethod
      : initialType === 'income'
      ? 'Bank Transfer'
      : 'UPI'
  );
  const [notes, setNotes] = useState(() => editingTransaction?.notes ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Calculator state
  const [calcExpr, setCalcExpr] = useState(() =>
    editingTransaction ? String(editingTransaction.amount) : '0'
  );
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [calcError, setCalcError] = useState<string | null>(null);

  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const submittingRef = useRef(false);

  const availableCategories =
    type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleTypeChange = useCallback(
    (nextType: TransactionType) => {
      setType(nextType);
      const list = nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
      if (!list.includes(category as never)) {
        setCategory(list[0]);
      }
    },
    [category]
  );

  const handleTabSelect = (nextTab: ModalTab) => {
    setActiveTab(nextTab);
    setCalcError(null);
    if (nextTab === 'expense' || nextTab === 'income') {
      handleTypeChange(nextTab);
    } else if (calcExpr === '0' && amount && Number(amount) > 0) {
      setCalcExpr(amount);
    }
  };

  // Calculator handlers
  const handleCalcDigit = useCallback(
    (digit: string) => {
      setCalcError(null);
      if (justEvaluated) {
        setJustEvaluated(false);
        setCalcExpr(digit === '00' ? '0' : digit);
        return;
      }
      setCalcExpr((prev) => {
        if (prev.length >= 42) return prev;
        if (prev === '0') {
          return digit === '00' ? '0' : digit;
        }
        const lastChar = prev[prev.length - 1];
        if (lastChar === '%') {
          return `${prev}*${digit === '00' ? '0' : digit}`;
        }
        const segments = prev.split(/[+\-*/]/);
        const currentSeg = segments[segments.length - 1] || '';
        if (currentSeg === '0') {
          return prev.slice(0, -1) + (digit === '00' ? '0' : digit);
        }
        if (currentSeg.length >= 12) return prev;
        return prev + digit;
      });
    },
    [justEvaluated]
  );

  const handleCalcDecimal = useCallback(() => {
    setCalcError(null);
    if (justEvaluated) {
      setJustEvaluated(false);
      setCalcExpr('0.');
      return;
    }
    setCalcExpr((prev) => {
      const segments = prev.split(/[+\-*/]/);
      const currentSeg = segments[segments.length - 1] || '';
      if (currentSeg.includes('.') || currentSeg.includes('%')) return prev;
      if (currentSeg === '') return `${prev}0.`;
      return `${prev}.`;
    });
  }, [justEvaluated]);

  const handleCalcOp = useCallback((op: '+' | '-' | '*' | '/') => {
    setCalcError(null);
    setJustEvaluated(false);
    setCalcExpr((prev) => {
      if (prev.length >= 42) return prev;
      const last = prev[prev.length - 1];
      if (last === '+' || last === '-' || last === '*' || last === '/') {
        if (prev.length === 1 && prev === '-') return prev;
        return prev.slice(0, -1) + op;
      }
      if (last === '.') {
        return prev.slice(0, -1) + op;
      }
      return prev + op;
    });
  }, []);

  const handleCalcPercent = useCallback(() => {
    setCalcError(null);
    setJustEvaluated(false);
    setCalcExpr((prev) => {
      const last = prev[prev.length - 1];
      if (!last || /[+\-*/.%]/.test(last)) return prev;
      return `${prev}%`;
    });
  }, []);

  const handleCalcBackspace = useCallback(() => {
    setCalcError(null);
    if (justEvaluated) {
      setJustEvaluated(false);
      setCalcExpr('0');
      return;
    }
    setCalcExpr((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)));
  }, [justEvaluated]);

  const handleCalcClear = useCallback(() => {
    setCalcError(null);
    setJustEvaluated(false);
    setCalcExpr('0');
  }, []);

  const handleCalcEquals = useCallback(() => {
    const res = evaluateCalcExpression(calcExpr);
    if (res.error || res.value === null) {
      setCalcError(res.error || 'Invalid calculation');
      return;
    }
    setCalcError(null);
    setCalcExpr(String(res.value));
    setJustEvaluated(true);
  }, [calcExpr]);

  const liveCalc = useMemo(() => evaluateCalcExpression(calcExpr), [calcExpr]);
  const hasOperatorInExpr = /[+\-*/%]/.test(calcExpr.replace(/^-/, ''));

  const handleUseCalculatedAmount = (targetType: TransactionType) => {
    const res = evaluateCalcExpression(calcExpr);
    if (res.error || res.value === null) {
      setCalcError(res.error || 'Invalid calculation');
      return;
    }
    const rounded = Math.round(res.value * 100) / 100;
    if (rounded <= 0 || rounded > 1000000000) {
      setCalcError('Calculate an amount greater than 0.');
      return;
    }

    setCalcError(null);
    setAmount(String(rounded));
    setErrors((prev) => {
      const next = { ...prev };
      delete next.amount;
      return next;
    });
    handleTypeChange(targetType);
    if (!editingTransaction) {
      setPaymentMethod(targetType === 'income' ? 'Bank Transfer' : 'UPI');
    }
    setActiveTab(targetType);

    setTimeout(() => {
      if (!title.trim()) {
        titleInputRef.current?.focus();
      }
    }, 40);
  };

  useEffect(() => {
    if (activeTab !== 'calculator') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleCalcDigit(e.key);
      } else if (e.key === '.') {
        e.preventDefault();
        handleCalcDecimal();
      } else if (e.key === '+' || e.key === '-' || e.key === '*' || e.key === '/') {
        e.preventDefault();
        handleCalcOp(e.key);
      } else if (e.key === '%') {
        e.preventDefault();
        handleCalcPercent();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleCalcBackspace();
      } else if (e.key === '=' || (e.key === 'Enter' && target?.tagName !== 'BUTTON')) {
        e.preventDefault();
        handleCalcEquals();
      } else if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        handleCalcClear();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeTab,
    handleCalcDigit,
    handleCalcDecimal,
    handleCalcOp,
    handleCalcPercent,
    handleCalcBackspace,
    handleCalcEquals,
    handleCalcClear,
  ]);

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      nextErrors.title = 'Please enter a transaction title.';
    } else if (trimmedTitle.length > 120) {
      nextErrors.title = 'Title must be 120 characters or fewer.';
    }
    const parsedAmount = Number(amount);
    if (!amount || Number.isNaN(parsedAmount) || parsedAmount <= 0 || parsedAmount > 1000000000) {
      nextErrors.amount = 'Enter a valid amount between 0.01 and 1,000,000,000.';
    }
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      nextErrors.date = 'Please select a valid date (YYYY-MM-DD).';
    }
    if (notes.trim().length > 300) {
      nextErrors.notes = 'Notes must be 300 characters or fewer.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTab === 'calculator' || submittingRef.current) return;
    if (!validate()) return;

    submittingRef.current = true;
    setIsSubmitting(true);
    if (!editingTransaction) {
      unlockTransactionAudio();
    }
    void Promise.resolve(
      onSave(
        {
          title: title.trim(),
          amount: Math.round(Number(amount) * 100) / 100,
          type,
          category,
          date,
          paymentMethod,
          notes: notes.trim() || undefined,
        },
        editingTransaction?.id
      )
    ).catch(() => {
      submittingRef.current = false;
      setIsSubmitting(false);
    });
    if (editingTransaction) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 sm:bg-black/45 sm:backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-modal-backdrop touch-manipulation"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-[#151B17] rounded-t-2xl sm:rounded-2xl border-t sm:border border-[#EAECE8] dark:border-[#263029] sm:shadow-xl overflow-hidden [contain:layout_style] animate-modal-sheet"
        onClick={(e) => e.stopPropagation()}
      >
              <div className="sm:hidden flex justify-center pt-2.5 pb-0.5">
                <div className="w-9 h-1 rounded-full bg-[#DCE1DA] dark:bg-[#2F3A32]" />
              </div>
              <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 border-b border-[#EAECE8] dark:border-[#222A24]">
                <h2
                  id="tx-modal-title"
                  className="font-display text-base sm:text-lg font-bold text-[#181C19] dark:text-[#EDF2EE]"
                >
                  {editingTransaction ? 'Edit Transaction' : 'New Transaction'}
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

              <form
                onSubmit={handleSubmit}
                className="p-4 sm:p-6 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-3.5 sm:space-y-4 max-h-[85vh] sm:max-h-[82vh] overflow-y-auto overscroll-contain"
              >
                {/* Type & Calculator Switcher */}
                <div>
                  <label className="block text-xs font-semibold text-[#4D574F] dark:text-[#A3B0A7] mb-1.5">
                    Transaction Type
                  </label>
                  <div className="grid grid-cols-3 gap-1 sm:gap-1.5 p-1 rounded-xl bg-[#F4F6F3] dark:bg-[#1C241F] border border-[#E6EAE4] dark:border-[#28322B]">
                    <button
                      type="button"
                      onClick={() => handleTabSelect('expense')}
                      className={`min-h-[40px] sm:min-h-0 py-2 px-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        activeTab === 'expense'
                          ? 'bg-[#DC2626] text-white shadow-xs'
                          : 'text-[#4D574F] dark:text-[#A3B0A7] hover:text-[#181C19] dark:hover:text-white'
                      }`}
                    >
                      Expense
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTabSelect('income')}
                      className={`min-h-[40px] sm:min-h-0 py-2 px-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        activeTab === 'income'
                          ? 'bg-[#144E2D] text-white shadow-xs'
                          : 'text-[#4D574F] dark:text-[#A3B0A7] hover:text-[#181C19] dark:hover:text-white'
                      }`}
                    >
                      Income
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTabSelect('calculator')}
                      className={`min-h-[40px] sm:min-h-0 py-2 px-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                        activeTab === 'calculator'
                          ? 'bg-white dark:bg-[#2A352E] text-[#181C19] dark:text-[#EDF2EE] shadow-xs'
                          : 'text-[#4D574F] dark:text-[#A3B0A7] hover:text-[#181C19] dark:hover:text-white'
                      }`}
                    >
                      <Calculator className="w-3.5 h-3.5 shrink-0" />
                      <span>Calculator</span>
                    </button>
                  </div>
                </div>

                {activeTab === 'calculator' ? (
                  <div className="space-y-3">
                    {/* Calculator Display */}
                    <div className="rounded-xl bg-[#F4F6F3] dark:bg-[#1A221D] border border-[#E6EAE4] dark:border-[#263029] px-4 py-3 text-right">
                      <div className="min-h-[18px] text-xs font-medium text-[#647067] dark:text-[#96A399] tabular-nums truncate">
                        {hasOperatorInExpr ? formatCalcDisplay(calcExpr) : 'Calculate amount'}
                      </div>
                      <div className="mt-0.5 font-display text-2xl sm:text-[28px] font-bold tracking-tight text-[#181C19] dark:text-[#EDF2EE] tabular-nums truncate">
                        {hasOperatorInExpr
                          ? liveCalc.value !== null
                            ? `= ${liveCalc.value.toLocaleString(undefined, { maximumFractionDigits: 4 })}`
                            : '—'
                          : formatCalcDisplay(calcExpr)}
                      </div>
                      {calcError && (
                        <p className="mt-1 text-xs font-medium text-[#DC2626] dark:text-[#F87171]">
                          {calcError}
                        </p>
                      )}
                    </div>

                    {/* Calculator Keypad */}
                    <div className="grid grid-cols-4 gap-2">
                      <button
                        type="button"
                        onClick={handleCalcClear}
                        className="h-11 rounded-xl bg-[#FDECEC] hover:bg-[#FADADA] dark:bg-[#2F1A1D] dark:hover:bg-[#3B2125] text-[#DC2626] dark:text-[#F87171] font-semibold text-sm transition-colors active:scale-[0.97] cursor-pointer"
                      >
                        C
                      </button>
                      <button
                        type="button"
                        onClick={handleCalcBackspace}
                        aria-label="Backspace"
                        className="h-11 rounded-xl bg-[#F1F4EF] hover:bg-[#E5EAE2] dark:bg-[#1E2621] dark:hover:bg-[#28332C] text-[#353C37] dark:text-[#C5D1C8] flex items-center justify-center transition-colors active:scale-[0.97] cursor-pointer"
                      >
                        <Delete className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={handleCalcPercent}
                        className="h-11 rounded-xl bg-[#F1F4EF] hover:bg-[#E5EAE2] dark:bg-[#1E2621] dark:hover:bg-[#28332C] text-[#181C19] dark:text-[#EDF2EE] font-semibold text-base transition-colors active:scale-[0.97] cursor-pointer"
                      >
                        %
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCalcOp('/')}
                        aria-label="Divide"
                        className="h-11 rounded-xl bg-[#E7F1E9] hover:bg-[#D7E8DA] dark:bg-[#1A3323] dark:hover:bg-[#22412E] text-[#144E2D] dark:text-[#6EE7B7] font-bold text-lg transition-colors active:scale-[0.97] cursor-pointer"
                      >
                        ÷
                      </button>

                      {['7', '8', '9'].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => handleCalcDigit(d)}
                          className="h-11 rounded-xl bg-[#FAFBF9] hover:bg-[#EFF2EE] dark:bg-[#1B231E] dark:hover:bg-[#242E28] border border-[#E6EAE4] dark:border-[#28322B] text-[#181C19] dark:text-[#EDF2EE] font-display font-semibold text-base tabular-nums transition-colors active:scale-[0.97] cursor-pointer"
                        >
                          {d}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => handleCalcOp('*')}
                        aria-label="Multiply"
                        className="h-11 rounded-xl bg-[#E7F1E9] hover:bg-[#D7E8DA] dark:bg-[#1A3323] dark:hover:bg-[#22412E] text-[#144E2D] dark:text-[#6EE7B7] font-bold text-lg transition-colors active:scale-[0.97] cursor-pointer"
                      >
                        ×
                      </button>

                      {['4', '5', '6'].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => handleCalcDigit(d)}
                          className="h-11 rounded-xl bg-[#FAFBF9] hover:bg-[#EFF2EE] dark:bg-[#1B231E] dark:hover:bg-[#242E28] border border-[#E6EAE4] dark:border-[#28322B] text-[#181C19] dark:text-[#EDF2EE] font-display font-semibold text-base tabular-nums transition-colors active:scale-[0.97] cursor-pointer"
                        >
                          {d}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => handleCalcOp('-')}
                        aria-label="Subtract"
                        className="h-11 rounded-xl bg-[#E7F1E9] hover:bg-[#D7E8DA] dark:bg-[#1A3323] dark:hover:bg-[#22412E] text-[#144E2D] dark:text-[#6EE7B7] font-bold text-lg transition-colors active:scale-[0.97] cursor-pointer"
                      >
                        −
                      </button>

                      {['1', '2', '3'].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => handleCalcDigit(d)}
                          className="h-11 rounded-xl bg-[#FAFBF9] hover:bg-[#EFF2EE] dark:bg-[#1B231E] dark:hover:bg-[#242E28] border border-[#E6EAE4] dark:border-[#28322B] text-[#181C19] dark:text-[#EDF2EE] font-display font-semibold text-base tabular-nums transition-colors active:scale-[0.97] cursor-pointer"
                        >
                          {d}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => handleCalcOp('+')}
                        aria-label="Add"
                        className="h-11 rounded-xl bg-[#E7F1E9] hover:bg-[#D7E8DA] dark:bg-[#1A3323] dark:hover:bg-[#22412E] text-[#144E2D] dark:text-[#6EE7B7] font-bold text-lg transition-colors active:scale-[0.97] cursor-pointer"
                      >
                        +
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCalcDigit('00')}
                        className="h-11 rounded-xl bg-[#FAFBF9] hover:bg-[#EFF2EE] dark:bg-[#1B231E] dark:hover:bg-[#242E28] border border-[#E6EAE4] dark:border-[#28322B] text-[#181C19] dark:text-[#EDF2EE] font-display font-semibold text-base tabular-nums transition-colors active:scale-[0.97] cursor-pointer"
                      >
                        00
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCalcDigit('0')}
                        className="h-11 rounded-xl bg-[#FAFBF9] hover:bg-[#EFF2EE] dark:bg-[#1B231E] dark:hover:bg-[#242E28] border border-[#E6EAE4] dark:border-[#28322B] text-[#181C19] dark:text-[#EDF2EE] font-display font-semibold text-base tabular-nums transition-colors active:scale-[0.97] cursor-pointer"
                      >
                        0
                      </button>
                      <button
                        type="button"
                        onClick={handleCalcDecimal}
                        className="h-11 rounded-xl bg-[#FAFBF9] hover:bg-[#EFF2EE] dark:bg-[#1B231E] dark:hover:bg-[#242E28] border border-[#E6EAE4] dark:border-[#28322B] text-[#181C19] dark:text-[#EDF2EE] font-display font-bold text-lg transition-colors active:scale-[0.97] cursor-pointer"
                      >
                        .
                      </button>
                      <button
                        type="button"
                        onClick={handleCalcEquals}
                        aria-label="Equals"
                        className="h-11 rounded-xl bg-[#181C19] hover:bg-[#2B322D] dark:bg-[#2B3930] dark:hover:bg-[#35463B] text-white font-bold text-lg transition-colors active:scale-[0.97] cursor-pointer"
                      >
                        =
                      </button>
                    </div>

                    {/* Direct Transfer Actions */}
                    <div className="pt-1 grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleUseCalculatedAmount('expense')}
                        className="h-11 px-4 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Add Expense
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUseCalculatedAmount('income')}
                        className="h-11 px-4 rounded-xl bg-[#144E2D] hover:bg-[#0E3A21] dark:bg-[#1E6B3F] dark:hover:bg-[#185733] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Add Income
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Title & Amount */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                      <div>
                        <label
                          htmlFor="tx-title"
                          className="block text-xs font-semibold text-[#4D574F] dark:text-[#A3B0A7] mb-1.5"
                        >
                          Transaction Title *
                        </label>
                        <input
                          ref={titleInputRef}
                          id="tx-title"
                          type="text"
                          maxLength={120}
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                          placeholder={type === 'income' ? 'e.g., Monthly Salary' : 'e.g., Coffee & Lunch'}
                          className="w-full h-11 sm:h-10 px-3.5 rounded-xl bg-[#FAFBF9] dark:bg-[#1B231E] border border-[#E2E6E0] dark:border-[#2A342D] text-base sm:text-sm text-[#181C19] dark:text-[#EDF2EE] focus:outline-none focus:border-[#144E2D] dark:focus:border-[#4ADE80]"
                        />
                        {errors.title && (
                          <p className="text-xs text-[#DC2626] dark:text-[#F87171] mt-1">{errors.title}</p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="tx-amount"
                          className="block text-xs font-semibold text-[#4D574F] dark:text-[#A3B0A7] mb-1.5"
                        >
                          Amount *
                        </label>
                        <input
                          id="tx-amount"
                          type="number"
                          inputMode="decimal"
                          step="0.01"
                          min="0"
                          value={amount}
                          onChange={(e) => setAmount(e.target.value)}
                          placeholder="0"
                          className="w-full h-11 sm:h-10 px-3.5 rounded-xl bg-[#FAFBF9] dark:bg-[#1B231E] border border-[#E2E6E0] dark:border-[#2A342D] text-base sm:text-sm text-[#181C19] dark:text-[#EDF2EE] tabular-nums focus:outline-none focus:border-[#144E2D] dark:focus:border-[#4ADE80]"
                        />
                        {errors.amount && (
                          <p className="text-xs text-[#DC2626] dark:text-[#F87171] mt-1">{errors.amount}</p>
                        )}
                      </div>
                    </div>

                    {/* Category & Date */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                      <div>
                        <label
                          htmlFor="tx-category"
                          className="block text-xs font-semibold text-[#4D574F] dark:text-[#A3B0A7] mb-1.5"
                        >
                          Category
                        </label>
                        <select
                          id="tx-category"
                          value={category}
                          onChange={(e) => setCategory(e.target.value as Category)}
                          className="w-full h-11 sm:h-10 px-3 rounded-xl bg-[#FAFBF9] dark:bg-[#1B231E] border border-[#E2E6E0] dark:border-[#2A342D] text-base sm:text-sm text-[#181C19] dark:text-[#EDF2EE] focus:outline-none focus:border-[#144E2D] dark:focus:border-[#4ADE80]"
                        >
                          {availableCategories.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="tx-date"
                          className="block text-xs font-semibold text-[#4D574F] dark:text-[#A3B0A7] mb-1.5"
                        >
                          Date *
                        </label>
                        <input
                          id="tx-date"
                          type="date"
                          value={date}
                          onChange={(e) => setDate(e.target.value)}
                          className="w-full h-11 sm:h-10 px-3 rounded-xl bg-[#FAFBF9] dark:bg-[#1B231E] border border-[#E2E6E0] dark:border-[#2A342D] text-base sm:text-sm text-[#181C19] dark:text-[#EDF2EE] focus:outline-none focus:border-[#144E2D] dark:focus:border-[#4ADE80]"
                        />
                        {errors.date && (
                          <p className="text-xs text-[#DC2626] dark:text-[#F87171] mt-1">{errors.date}</p>
                        )}
                      </div>
                    </div>

                    {/* Payment Method */}
                    <div>
                      <label
                        htmlFor="tx-payment"
                        className="block text-xs font-semibold text-[#4D574F] dark:text-[#A3B0A7] mb-1.5"
                      >
                        Payment Method
                      </label>
                      <select
                        id="tx-payment"
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                        className="w-full h-11 sm:h-10 px-3 rounded-xl bg-[#FAFBF9] dark:bg-[#1B231E] border border-[#E2E6E0] dark:border-[#2A342D] text-base sm:text-sm text-[#181C19] dark:text-[#EDF2EE] focus:outline-none focus:border-[#144E2D] dark:focus:border-[#4ADE80]"
                      >
                        {PAYMENT_METHODS.map((pm) => (
                          <option key={pm} value={pm}>
                            {pm}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Optional Notes */}
                    <div>
                      <label
                        htmlFor="tx-notes"
                        className="block text-xs font-semibold text-[#4D574F] dark:text-[#A3B0A7] mb-1.5"
                      >
                        Notes / Merchant (Optional)
                      </label>
                      <textarea
                        id="tx-notes"
                        rows={2}
                        maxLength={300}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="e.g., McDonald's, Client invoice #42"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAFBF9] dark:bg-[#1B231E] border border-[#E2E6E0] dark:border-[#2A342D] text-base sm:text-sm text-[#181C19] dark:text-[#EDF2EE] focus:outline-none focus:border-[#144E2D] dark:focus:border-[#4ADE80] resize-none"
                      />
                      {errors.notes && (
                        <p className="text-xs text-[#DC2626] dark:text-[#F87171] mt-1">{errors.notes}</p>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="pt-2 grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2.5 sm:gap-3">
                      <button
                        type="button"
                        onClick={onClose}
                        className="h-11 sm:h-auto px-4 sm:py-2.5 rounded-xl border border-[#E2E6E0] dark:border-[#2A342D] text-sm font-semibold text-[#353C37] dark:text-[#C5D1C8] hover:bg-[#F4F6F3] dark:hover:bg-[#1E2621] transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="h-11 sm:h-auto px-4 sm:px-5 sm:py-2.5 rounded-xl bg-[#144E2D] hover:bg-[#0E3A21] dark:bg-[#1E6B3F] dark:hover:bg-[#185733] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {isSubmitting
                          ? 'Saving...'
                          : editingTransaction
                          ? 'Save Changes'
                          : 'Save Transaction'}
                      </button>
                    </div>
                  </>
                )}
              </form>
      </div>
    </div>
  );
};

export const TransactionModal: React.FC<TransactionModalProps> = React.memo(({
  isOpen,
  initialType,
  editingTransaction,
  defaultDate,
  onClose,
  onSave,
}) => {
  if (!isOpen) return null;

  return (
    <TransactionModalContent
      key={editingTransaction?.id || `new-${initialType || 'expense'}`}
      initialType={initialType}
      editingTransaction={editingTransaction}
      defaultDate={defaultDate}
      onClose={onClose}
      onSave={onSave}
    />
  );
});

TransactionModal.displayName = 'TransactionModal';
