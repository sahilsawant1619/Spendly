import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  DocumentReference,
  getDoc,
  getDocFromCache,
  getDocFromServer,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_SETTINGS,
  DEMO_GOALS,
  DEMO_MONTHLY_BUDGET,
  DEMO_TRANSACTIONS,
} from '../data/demoData';
import {
  db,
  handleFirestoreError,
  isOfflineFirestoreError,
  isTransientFirestoreTargetError,
  OperationType,
} from '../firebase';
import {
  AppSettings,
  Category,
  CurrencyCode,
  EXPENSE_CATEGORIES,
  FinancialGoal,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  PaymentMethod,
  ThemeMode,
  Transaction,
  TransactionType,
} from '../types/finance';

const VALID_CURRENCIES: CurrencyCode[] = ['INR', 'USD', 'EUR', 'GBP'];
const VALID_THEMES: ThemeMode[] = ['light', 'dark'];
const VALID_EXPENSE_CATEGORIES = new Set<string>(EXPENSE_CATEGORIES);
const VALID_INCOME_CATEGORIES = new Set<string>(INCOME_CATEGORIES);
const VALID_PAYMENT_METHODS = new Set<string>(PAYMENT_METHODS);

export const MAX_FIRESTORE_BATCH_WRITES = 450;
export const TRANSACTIONS_QUERY_LIMIT = 2000;
export const GOALS_QUERY_LIMIT = 500;

export function chunkArray<T>(items: T[], maxChunkSize = MAX_FIRESTORE_BATCH_WRITES): T[][] {
  const safeSize = Math.max(1, Math.min(MAX_FIRESTORE_BATCH_WRITES, Math.floor(maxChunkSize)));
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += safeSize) {
    chunks.push(items.slice(i, i + safeSize));
  }
  return chunks;
}

export function isValidCalendarDate(dateStr: string): boolean {
  if (!/^(19|20)\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(dateStr)) {
    return false;
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function isBrowserOnline(): boolean {
  return typeof navigator === 'undefined' || navigator.onLine;
}

/**
 * Local-first commit wrapper for Firestore mutations with persistentLocalCache.
 * Firestore immediately writes to local IndexedDB and fires onSnapshot listeners,
 * but the returned Promise waits for remote server acknowledgement.
 * When offline (or on a stalled network), we resolve cleanly once queued locally
 * so the UI & animations never hang, while still catching non-offline errors.
 */
async function commitFirestoreWrite(
  writePromise: Promise<void>,
  operationType: OperationType,
  path: string
): Promise<void> {
  // Always attach a background catch to avoid unhandled rejections when queued offline
  let settled = false;
  const guarded = writePromise.then(
    () => {
      settled = true;
    },
    (error) => {
      settled = true;
      if (isOfflineFirestoreError(error) || !isBrowserOnline()) {
        return;
      }
      handleFirestoreError(error, operationType, path);
    }
  );

  if (!isBrowserOnline()) {
    // Allow microtask queue to flush IndexedDB local write, then return immediately
    void guarded.catch((err) => {
      if (import.meta.env.DEV) {
        console.error('Deferred sync error:', err);
      }
    });
    return;
  }

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<void>((resolve) => {
    timeoutId = setTimeout(resolve, 650);
  });

  try {
    await Promise.race([guarded, timeoutPromise]);
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  }

  // If the write is still pending on a slow/captive network, ensure late errors don't go unhandled
  if (!settled) {
    void guarded.catch((err) => {
      if (import.meta.env.DEV) {
        console.error('Background sync error:', err);
      }
    });
  }
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
}

function toMillis(value: unknown): number {
  if (value instanceof Timestamp) {
    return value.toMillis();
  }
  if (typeof value === 'number') {
    return value;
  }
  return Date.now();
}

function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

function sanitizeTransactionPayload(
  uid: string,
  data: Omit<Transaction, 'id' | 'createdAt'>
) {
  const type: TransactionType = data.type === 'income' ? 'income' : 'expense';
  const allowedCategories =
    type === 'income' ? VALID_INCOME_CATEGORIES : VALID_EXPENSE_CATEGORIES;
  const category: Category = allowedCategories.has(data.category)
    ? data.category
    : 'Other';
  const paymentMethod: PaymentMethod = VALID_PAYMENT_METHODS.has(data.paymentMethod)
    ? data.paymentMethod
    : 'Other';
  const amount = Math.min(1000000000, Math.max(0.01, Number(data.amount) || 0));
  const title = clampString(data.title || 'Transaction', 120) || 'Transaction';
  const date = isValidCalendarDate(data.date)
    ? data.date
    : new Date().toISOString().slice(0, 10);
  const notes = data.notes ? clampString(data.notes, 300) : '';

  return {
    userId: uid,
    title,
    amount,
    type,
    category,
    date,
    paymentMethod,
    ...(notes ? { notes } : {}),
  };
}

function sanitizeGoalPayload(uid: string, data: Omit<FinancialGoal, 'id'>) {
  const title = clampString(data.title || 'Savings Goal', 100) || 'Savings Goal';
  const targetAmount = Math.min(
    1000000000,
    Math.max(1, Math.round(Number(data.targetAmount) || 1))
  );
  const currentAmount = Math.min(
    1000000000,
    Math.max(0, Math.round(Number(data.currentAmount) || 0))
  );
  const deadline = isValidCalendarDate(data.deadline)
    ? data.deadline
    : '2027-06-30';
  const category = clampString(data.category || 'Savings', 40) || 'Savings';

  return {
    userId: uid,
    title,
    targetAmount,
    currentAmount,
    deadline,
    category,
  };
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const inFlightProfileChecks = new Map<string, Promise<{ isNewUser: boolean }>>();

export async function ensureUserProfile(user: User): Promise<{ isNewUser: boolean }> {
  const existingPromise = inFlightProfileChecks.get(user.uid);
  if (existingPromise) {
    return existingPromise;
  }

  const run = ensureUserProfileInternal(user).finally(() => {
    inFlightProfileChecks.delete(user.uid);
  });
  inFlightProfileChecks.set(user.uid, run);
  return run;
}

async function ensureUserProfileInternal(user: User): Promise<{ isNewUser: boolean }> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);

  // Fast cache check avoids allocating duplicate persistent watch targets on returning launches
  try {
    const cached = await getDocFromCache(userRef);
    if (cached.exists()) {
      return { isNewUser: false };
    }
  } catch {
    // Cache miss — continue below if online
  }

  if (!isBrowserOnline()) {
    return { isNewUser: false };
  }

  let existingSnap;
  let lastError: unknown = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      if (attempt > 0) {
        await sleep(450);
      }
      if (attempt === 0) {
        let timeoutId: ReturnType<typeof setTimeout> | undefined;
        const timeoutErr = new Promise<never>((_, reject) => {
          timeoutId = setTimeout(
            () => reject(new Error('Could not reach Cloud Firestore backend within timeout.')),
            4000
          );
        });
        try {
          existingSnap = await Promise.race([getDocFromServer(userRef), timeoutErr]);
        } finally {
          if (timeoutId !== undefined) {
            clearTimeout(timeoutId);
          }
        }
      } else {
        existingSnap = await getDoc(userRef);
      }
      lastError = null;
      break;
    } catch (error) {
      lastError = error;
      if (isOfflineFirestoreError(error) || isTransientFirestoreTargetError(error)) {
        if (import.meta.env.DEV && isTransientFirestoreTargetError(error)) {
          console.warn('Recovering from transient Firestore target collision during profile check.');
        }
        continue;
      }
      handleFirestoreError(error, OperationType.GET, userPath);
    }
  }

  if (lastError) {
    // Fallback gracefully instead of crashing the UI on transient offline or Target ID collisions
    try {
      const cached = await getDocFromCache(userRef);
      if (cached.exists()) {
        return { isNewUser: false };
      }
    } catch {
      // Cache miss — let onSnapshot stream take over safely
    }
    return { isNewUser: false };
  }

  if (existingSnap && existingSnap.exists()) {
    return { isNewUser: false };
  }

  const displayName = clampString(
    user.displayName || user.email?.split('@')[0] || DEFAULT_SETTINGS.userName,
    80
  ) || DEFAULT_SETTINGS.userName;

  const cachedTheme =
    typeof window !== 'undefined' && localStorage.getItem('spendly_theme') === 'dark'
      ? 'dark'
      : DEFAULT_SETTINGS.theme;

  await commitFirestoreWrite(
    setDoc(userRef, {
      uid: user.uid,
      userName: displayName,
      currency: DEFAULT_SETTINGS.currency,
      theme: cachedTheme,
      monthlyBudget: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }),
    OperationType.CREATE,
    userPath
  );

  // New accounts start completely clean (0 transactions, 0 goals, no preset budget)
  return { isNewUser: true };
}

export async function seedDemoDataForUser(uid: string): Promise<void> {
  const batch = writeBatch(db);
  const basePath = `users/${uid}`;

  for (const tx of DEMO_TRANSACTIONS) {
    const txId = sanitizeId(tx.id);
    const ref = doc(db, 'users', uid, 'transactions', txId);
    const payload = sanitizeTransactionPayload(uid, tx);
    batch.set(ref, {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const goal of DEMO_GOALS) {
    const goalId = sanitizeId(goal.id);
    const ref = doc(db, 'users', uid, 'goals', goalId);
    const payload = sanitizeGoalPayload(uid, goal);
    batch.set(ref, {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  batch.update(doc(db, 'users', uid), {
    monthlyBudget: DEMO_MONTHLY_BUDGET,
    updatedAt: serverTimestamp(),
  });

  await commitFirestoreWrite(
    batch.commit(),
    OperationType.WRITE,
    `${basePath}/transactions`
  );
}

function subscribeWithRecovery(
  attach: (handleListenerError: (error: unknown) => void) => () => void,
  operationType: OperationType,
  path: string,
  onFatalError: (err: Error) => void
): () => void {
  let disposed = false;
  let currentUnsub: (() => void) | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let attempts = 0;

  const start = () => {
    if (disposed) return;
    currentUnsub = attach((error) => {
      if (disposed) return;
      if (isOfflineFirestoreError(error) || !isBrowserOnline()) {
        return;
      }
      if (isTransientFirestoreTargetError(error) && attempts < 3) {
        attempts += 1;
        if (import.meta.env.DEV) {
          console.warn(`Resubscribing after transient Firestore target conflict (${path}) [attempt ${attempts}]`);
        }
        try {
          currentUnsub?.();
        } catch {
          // Ignore teardown errors
        }
        retryTimer = setTimeout(start, 350 * attempts);
        return;
      }
      try {
        handleFirestoreError(error, operationType, path);
      } catch (wrapped) {
        onFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    });
  };

  start();

  return () => {
    disposed = true;
    if (retryTimer !== undefined) {
      clearTimeout(retryTimer);
    }
    try {
      currentUnsub?.();
    } catch {
      // Ignore teardown errors
    }
  };
}

export function subscribeUserProfile(
  uid: string,
  onData: (settings: AppSettings) => void,
  onError: (err: Error) => void
): () => void {
  const path = `users/${uid}`;
  return subscribeWithRecovery(
    (handleListenerError) =>
      onSnapshot(
        doc(db, 'users', uid),
        (snap) => {
          if (!snap.exists()) return;
          const d = snap.data();
          const currency = VALID_CURRENCIES.includes(d.currency)
            ? (d.currency as CurrencyCode)
            : DEFAULT_SETTINGS.currency;
          const theme = VALID_THEMES.includes(d.theme)
            ? (d.theme as ThemeMode)
            : DEFAULT_SETTINGS.theme;
          onData({
            userName:
              typeof d.userName === 'string' && d.userName.trim()
                ? d.userName
                : DEFAULT_SETTINGS.userName,
            currency,
            theme,
            monthlyBudget:
              typeof d.monthlyBudget === 'number' && d.monthlyBudget >= 0
                ? d.monthlyBudget
                : DEFAULT_SETTINGS.monthlyBudget,
          });
        },
        handleListenerError
      ),
    OperationType.GET,
    path,
    onError
  );
}

export function subscribeTransactions(
  uid: string,
  onData: (txs: Transaction[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = `users/${uid}/transactions`;
  const q = query(
    collection(db, 'users', uid, 'transactions'),
    where('userId', '==', uid),
    limit(TRANSACTIONS_QUERY_LIMIT)
  );
  return subscribeWithRecovery(
    (handleListenerError) => {
      let hasDeliveredInitial = false;
      return onSnapshot(
        q,
        (snapshot) => {
          if (hasDeliveredInitial && snapshot.docChanges().length === 0) {
            return;
          }
          hasDeliveredInitial = true;
          const list: Transaction[] = snapshot.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              title: String(d.title || ''),
              amount: Number(d.amount || 0),
              type: d.type === 'income' ? 'income' : 'expense',
              category: (d.category || 'Other') as Category,
              date: String(d.date || ''),
              paymentMethod: (d.paymentMethod || 'Other') as PaymentMethod,
              notes: typeof d.notes === 'string' && d.notes ? d.notes : undefined,
              createdAt: toMillis(d.createdAt),
            };
          });
          list.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
          onData(list);
        },
        handleListenerError
      );
    },
    OperationType.LIST,
    path,
    onError
  );
}

export function subscribeGoals(
  uid: string,
  onData: (goals: FinancialGoal[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = `users/${uid}/goals`;
  const q = query(
    collection(db, 'users', uid, 'goals'),
    where('userId', '==', uid),
    limit(GOALS_QUERY_LIMIT)
  );
  return subscribeWithRecovery(
    (handleListenerError) => {
      let hasDeliveredInitial = false;
      return onSnapshot(
        q,
        (snapshot) => {
          if (hasDeliveredInitial && snapshot.docChanges().length === 0) {
            return;
          }
          hasDeliveredInitial = true;
          const list: FinancialGoal[] = snapshot.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              title: String(d.title || ''),
              targetAmount: Number(d.targetAmount || 0),
              currentAmount: Number(d.currentAmount || 0),
              deadline: String(d.deadline || ''),
              category: String(d.category || 'Savings'),
            };
          });
          onData(list);
        },
        handleListenerError
      );
    },
    OperationType.LIST,
    path,
    onError
  );
}

export async function updateUserSettingsDoc(
  uid: string,
  next: AppSettings
): Promise<void> {
  const path = `users/${uid}`;
  const userName = clampString(next.userName || 'User', 80) || 'User';
  const currency: CurrencyCode = VALID_CURRENCIES.includes(next.currency)
    ? next.currency
    : 'INR';
  const theme: ThemeMode = VALID_THEMES.includes(next.theme) ? next.theme : 'light';
  const monthlyBudget = Math.min(1000000000, Math.max(0, Math.round(next.monthlyBudget || 0)));

  const userRef = doc(db, 'users', uid);
  const writePromise = updateDoc(userRef, {
    userName,
    currency,
    theme,
    monthlyBudget,
    updatedAt: serverTimestamp(),
  }).catch((err) => {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code: unknown }).code)
        : '';
    if (code === 'not-found') {
      return setDoc(userRef, {
        uid,
        userName,
        currency,
        theme,
        monthlyBudget,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    throw err;
  });

  await commitFirestoreWrite(writePromise, OperationType.UPDATE, path);
}

export async function createTransactionDoc(
  uid: string,
  data: Omit<Transaction, 'id' | 'createdAt'>
): Promise<string> {
  const txId = sanitizeId(`tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  const path = `users/${uid}/transactions/${txId}`;
  const payload = sanitizeTransactionPayload(uid, data);

  await commitFirestoreWrite(
    setDoc(doc(db, 'users', uid, 'transactions', txId), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }),
    OperationType.CREATE,
    path
  );
  return txId;
}

export async function updateTransactionDoc(
  uid: string,
  txId: string,
  data: Omit<Transaction, 'id' | 'createdAt'>
): Promise<void> {
  const cleanId = sanitizeId(txId);
  const path = `users/${uid}/transactions/${cleanId}`;
  const payload = sanitizeTransactionPayload(uid, data);

  await commitFirestoreWrite(
    updateDoc(doc(db, 'users', uid, 'transactions', cleanId), {
      title: payload.title,
      amount: payload.amount,
      type: payload.type,
      category: payload.category,
      date: payload.date,
      paymentMethod: payload.paymentMethod,
      notes: payload.notes ? payload.notes : deleteField(),
      updatedAt: serverTimestamp(),
    }),
    OperationType.UPDATE,
    path
  );
}

export async function deleteTransactionDoc(uid: string, txId: string): Promise<void> {
  const cleanId = sanitizeId(txId);
  const path = `users/${uid}/transactions/${cleanId}`;
  await commitFirestoreWrite(
    deleteDoc(doc(db, 'users', uid, 'transactions', cleanId)),
    OperationType.DELETE,
    path
  );
}

export async function createGoalDoc(
  uid: string,
  data: Omit<FinancialGoal, 'id'>
): Promise<string> {
  const goalId = sanitizeId(`goal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  const path = `users/${uid}/goals/${goalId}`;
  const payload = sanitizeGoalPayload(uid, data);

  await commitFirestoreWrite(
    setDoc(doc(db, 'users', uid, 'goals', goalId), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }),
    OperationType.CREATE,
    path
  );
  return goalId;
}

export async function updateGoalDoc(
  uid: string,
  goalId: string,
  data: Omit<FinancialGoal, 'id'>
): Promise<void> {
  const cleanId = sanitizeId(goalId);
  const path = `users/${uid}/goals/${cleanId}`;
  const payload = sanitizeGoalPayload(uid, data);

  await commitFirestoreWrite(
    updateDoc(doc(db, 'users', uid, 'goals', cleanId), {
      title: payload.title,
      targetAmount: payload.targetAmount,
      currentAmount: payload.currentAmount,
      deadline: payload.deadline,
      category: payload.category,
      updatedAt: serverTimestamp(),
    }),
    OperationType.UPDATE,
    path
  );
}

export async function contributeGoalDoc(
  uid: string,
  goalId: string,
  nextCurrentAmount: number
): Promise<void> {
  const cleanId = sanitizeId(goalId);
  const path = `users/${uid}/goals/${cleanId}`;
  const clamped = Math.min(1000000000, Math.max(0, Math.round(nextCurrentAmount)));

  await commitFirestoreWrite(
    updateDoc(doc(db, 'users', uid, 'goals', cleanId), {
      currentAmount: clamped,
      updatedAt: serverTimestamp(),
    }),
    OperationType.UPDATE,
    path
  );
}

export async function deleteGoalDoc(uid: string, goalId: string): Promise<void> {
  const cleanId = sanitizeId(goalId);
  const path = `users/${uid}/goals/${cleanId}`;
  await commitFirestoreWrite(
    deleteDoc(doc(db, 'users', uid, 'goals', cleanId)),
    OperationType.DELETE,
    path
  );
}

async function commitDeletesInChunks(refs: DocumentReference[]): Promise<void> {
  const chunks = chunkArray(refs, MAX_FIRESTORE_BATCH_WRITES);
  for (const chunk of chunks) {
    const batch = writeBatch(db);
    for (const ref of chunk) {
      batch.delete(ref);
    }
    await batch.commit();
  }
}

async function deleteSubcollectionInBatches(
  uid: string,
  subcollectionName: 'transactions' | 'goals'
): Promise<void> {
  const MAX_PAGES = 200; // Supports up to 90,000 docs safely without infinite loops
  for (let page = 0; page < MAX_PAGES; page++) {
    const q = query(
      collection(db, 'users', uid, subcollectionName),
      where('userId', '==', uid),
      limit(MAX_FIRESTORE_BATCH_WRITES)
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      return;
    }
    const refs = snap.docs.map((d) => d.ref);
    await commitDeletesInChunks(refs);
    if (snap.size < MAX_FIRESTORE_BATCH_WRITES) {
      return;
    }
  }
}

/**
 * Deletes all user transactions and savings goals in safe sequential batches (<= 450 ops/batch),
 * while preserving the user's profile document and resetting monthlyBudget to 0.
 * Requires an active network connection so success is never reported on partial/offline state.
 */
export async function clearUserCollections(uid: string): Promise<void> {
  if (!isBrowserOnline()) {
    throw new Error('Please connect to the internet to clear all cloud data.');
  }

  const txPath = `users/${uid}/transactions`;
  const goalsPath = `users/${uid}/goals`;

  try {
    await deleteSubcollectionInBatches(uid, 'transactions');
    await deleteSubcollectionInBatches(uid, 'goals');
    await updateDoc(doc(db, 'users', uid), {
      monthlyBudget: 0,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${txPath} | ${goalsPath}`);
  }
}

/**
 * Permanently deletes all user-owned Firestore data (transactions, goals, and user profile doc)
 * in safe sequential batches of at most 450 writes per batch.
 * Must complete successfully before deleting the Firebase Auth account.
 */
export async function deleteAccountData(uid: string): Promise<void> {
  if (!isBrowserOnline()) {
    throw new Error('An active internet connection is required to permanently delete your account.');
  }

  const userPath = `users/${uid}`;

  try {
    await deleteSubcollectionInBatches(uid, 'transactions');
    await deleteSubcollectionInBatches(uid, 'goals');
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, userPath);
  }
}
