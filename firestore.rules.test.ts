/**
 * Spendly Firestore Security Rules Verification Matrix (Phase 0 Security TDD)
 * Covers the "Dirty Dozen" adversarial payloads against /users/{userId},
 * /users/{userId}/transactions/{transactionId}, and /users/{userId}/goals/{goalId}.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  actorUid: string | null;
  emailVerified: boolean;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED' | 'ALLOWED';
}

export const DIRTY_DOZEN_PAYLOADS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated read of user transaction',
    actorUid: null,
    emailVerified: false,
    operation: 'get',
    path: '/users/alice-uid/transactions/tx-1',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-user read of another user transaction',
    actorUid: 'alice-uid',
    emailVerified: true,
    operation: 'get',
    path: '/users/bob-uid/transactions/tx-1',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'User directory enumeration attempt',
    actorUid: 'alice-uid',
    emailVerified: true,
    operation: 'list',
    path: '/users',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Unverified email write attempt',
    actorUid: 'alice-uid',
    emailVerified: false,
    operation: 'create',
    path: '/users/alice-uid/transactions/tx-1',
    payload: {
      userId: 'alice-uid',
      title: 'Coffee',
      amount: 150,
      type: 'expense',
      category: 'Food & Dining',
      date: '2026-11-23',
      paymentMethod: 'UPI',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Identity spoofing on transaction create',
    actorUid: 'alice-uid',
    emailVerified: true,
    operation: 'create',
    path: '/users/alice-uid/transactions/tx-1',
    payload: {
      userId: 'bob-uid',
      title: 'Spoofed',
      amount: 100,
      type: 'expense',
      category: 'Other',
      date: '2026-11-23',
      paymentMethod: 'Cash',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow/ghost field injection (isAdmin: true)',
    actorUid: 'alice-uid',
    emailVerified: true,
    operation: 'create',
    path: '/users/alice-uid',
    payload: {
      uid: 'alice-uid',
      userName: 'Alice',
      currency: 'INR',
      theme: 'light',
      monthlyBudget: 16000,
      isAdmin: true,
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Negative transaction amount',
    actorUid: 'alice-uid',
    emailVerified: true,
    operation: 'create',
    path: '/users/alice-uid/transactions/tx-neg',
    payload: {
      userId: 'alice-uid',
      title: 'Invalid Negative',
      amount: -250,
      type: 'expense',
      category: 'Shopping',
      date: '2026-11-23',
      paymentMethod: 'UPI',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Oversized ID poisoning (>128 chars)',
    actorUid: 'alice-uid',
    emailVerified: true,
    operation: 'create',
    path: `/users/alice-uid/transactions/${'x'.repeat(200)}`,
    payload: {
      userId: 'alice-uid',
      title: 'Oversized ID',
      amount: 100,
      type: 'expense',
      category: 'Other',
      date: '2026-11-23',
      paymentMethod: 'UPI',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client-spoofed createdAt timestamp',
    actorUid: 'alice-uid',
    emailVerified: true,
    operation: 'create',
    path: '/users/alice-uid/transactions/tx-time',
    payload: {
      userId: 'alice-uid',
      title: 'Backdated timestamp',
      amount: 200,
      type: 'expense',
      category: 'Food & Dining',
      date: '2026-11-23',
      paymentMethod: 'UPI',
      createdAt: '2020-01-01T00:00:00Z',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Immutable userId mutation on update',
    actorUid: 'alice-uid',
    emailVerified: true,
    operation: 'update',
    path: '/users/alice-uid/transactions/tx-1',
    payload: {
      userId: 'bob-uid',
      title: 'Hijacked',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Invalid category enum value poisoning',
    actorUid: 'alice-uid',
    emailVerified: true,
    operation: 'update',
    path: '/users/alice-uid/transactions/tx-1',
    payload: {
      category: 'UnauthorizedCategory',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Cross-user goal update attempt',
    actorUid: 'alice-uid',
    emailVerified: true,
    operation: 'update',
    path: '/users/bob-uid/goals/goal-1',
    payload: {
      currentAmount: 999999,
    },
    expectedResult: 'PERMISSION_DENIED',
  },
];
