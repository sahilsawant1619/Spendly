export type AutoLockTimeout = 'never' | '5m' | '15m';

export interface PrivacyPrefs {
  hideAmountsOnLaunch: boolean;
  autoLockTimeout: AutoLockTimeout;
}

export interface SessionLockState {
  locked: boolean;
  lastActivityAt: number;
  lockedAt?: number;
}

export const PRIVACY_STORAGE_KEY = 'spendly_privacy_prefs';
export const PRIVACY_PREFS_EVENT = 'spendly:privacy-prefs-changed';

const LOCK_STATE_PREFIX = 'spendly_lock_state_';
const USER_PRIVACY_PREFIX = 'spendly_privacy_prefs_';
const DISCREET_SESSION_PREFIX = 'spendly_discreet_mode_';

const EXACT_LOCAL_KEYS_TO_CLEAR = [
  'spendly_feedback_notes',
  'spendly_notification_prefs',
  'spendly_dismissed_notifications',
  'spendly_seen_notifications',
  'spendly_privacy_prefs',
  'spendly_regional_prefs',
  'spendly_tagline_deck_expense',
  'spendly_tagline_deck_income',
  'spendly_v1_transactions',
  'spendly_v1_goals',
  'spendly_v1_settings',
  'spendly_v1_initialized',
];

const PREFIXES_TO_CLEAR = [
  'spendly_settings_cache_',
  'spendly_onboarding_pending_',
  LOCK_STATE_PREFIX,
  USER_PRIVACY_PREFIX,
  DISCREET_SESSION_PREFIX,
];

export const DEFAULT_PRIVACY_PREFS: PrivacyPrefs = {
  hideAmountsOnLaunch: false,
  autoLockTimeout: 'never',
};

export function getAutoLockDurationMs(timeout: AutoLockTimeout): number | null {
  if (timeout === '5m') return 5 * 60 * 1000;
  if (timeout === '15m') return 15 * 60 * 1000;
  return null;
}

function getStorage(storage?: Storage): Storage | null {
  if (storage) return storage;
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

function privacyKeyForUser(uid?: string): string {
  return uid ? `${USER_PRIVACY_PREFIX}${uid}` : PRIVACY_STORAGE_KEY;
}

export function loadPrivacyPrefs(uid?: string, storage?: Storage): PrivacyPrefs {
  const store = getStorage(storage);
  if (!store) return { ...DEFAULT_PRIVACY_PREFS };
  try {
    const raw =
      (uid ? store.getItem(privacyKeyForUser(uid)) : null) ??
      store.getItem(PRIVACY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PrivacyPrefs>;
      return {
        hideAmountsOnLaunch: Boolean(parsed.hideAmountsOnLaunch),
        autoLockTimeout:
          parsed.autoLockTimeout === '5m' || parsed.autoLockTimeout === '15m'
            ? parsed.autoLockTimeout
            : 'never',
      };
    }
  } catch {
    // Ignore storage errors
  }
  return { ...DEFAULT_PRIVACY_PREFS };
}

export function savePrivacyPrefs(
  prefs: PrivacyPrefs,
  uid?: string,
  storage?: Storage
): void {
  const store = getStorage(storage);
  if (store) {
    try {
      const serialized = JSON.stringify(prefs);
      store.setItem(privacyKeyForUser(uid), serialized);
      if (uid) {
        // Keep legacy key synced only for active user and wiped on sign-out
        store.removeItem(PRIVACY_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<PrivacyPrefs>(PRIVACY_PREFS_EVENT, { detail: prefs }));
  }
}

export function loadDiscreetModeOverride(uid: string, fallback: boolean): boolean {
  if (typeof window === 'undefined' || !window.sessionStorage) return fallback;
  try {
    const raw = window.sessionStorage.getItem(`${DISCREET_SESSION_PREFIX}${uid}`);
    if (raw === '1') return true;
    if (raw === '0') return false;
  } catch {
    // Ignore storage errors
  }
  return fallback;
}

export function saveDiscreetModeOverride(uid: string, masked: boolean): void {
  if (typeof window === 'undefined' || !window.sessionStorage) return;
  try {
    window.sessionStorage.setItem(`${DISCREET_SESSION_PREFIX}${uid}`, masked ? '1' : '0');
  } catch {
    // Ignore storage errors
  }
}

export function lockStateKeyForUser(uid: string): string {
  return `${LOCK_STATE_PREFIX}${uid}`;
}

export function loadSessionLockState(
  uid: string,
  storage?: Storage
): SessionLockState | null {
  const store = getStorage(storage);
  if (!store) return null;
  try {
    const raw = store.getItem(lockStateKeyForUser(uid));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SessionLockState>;
    if (typeof parsed.locked === 'boolean' && typeof parsed.lastActivityAt === 'number') {
      return {
        locked: parsed.locked,
        lastActivityAt: parsed.lastActivityAt,
        lockedAt: typeof parsed.lockedAt === 'number' ? parsed.lockedAt : undefined,
      };
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

export function isSessionLockedOrExpired(
  uid: string,
  timeout: AutoLockTimeout,
  now = Date.now(),
  storage?: Storage
): boolean {
  const state = loadSessionLockState(uid, storage);
  if (!state) return false;
  if (state.locked) return true;

  const durationMs = getAutoLockDurationMs(timeout);
  if (durationMs === null) return false;

  return state.lastActivityAt > 0 && now - state.lastActivityAt >= durationMs;
}

export function markSessionLocked(
  uid: string,
  now = Date.now(),
  storage?: Storage
): SessionLockState {
  const store = getStorage(storage);
  const existing = loadSessionLockState(uid, store ?? undefined);
  const next: SessionLockState = {
    locked: true,
    lastActivityAt: existing?.lastActivityAt ?? now,
    lockedAt: now,
  };
  if (store) {
    try {
      store.setItem(lockStateKeyForUser(uid), JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }
  return next;
}

export function unlockSessionState(
  uid: string,
  now = Date.now(),
  storage?: Storage
): SessionLockState {
  const store = getStorage(storage);
  const next: SessionLockState = {
    locked: false,
    lastActivityAt: now,
  };
  if (store) {
    try {
      store.setItem(lockStateKeyForUser(uid), JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }
  return next;
}

export function recordSessionActivity(
  uid: string,
  now = Date.now(),
  storage?: Storage
): SessionLockState {
  const store = getStorage(storage);
  const existing = loadSessionLockState(uid, store ?? undefined);
  // Never let passive activity events bypass an active lock
  if (existing?.locked) {
    return existing;
  }
  const next: SessionLockState = {
    locked: false,
    lastActivityAt: now,
  };
  if (store) {
    try {
      store.setItem(lockStateKeyForUser(uid), JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }
  return next;
}

export function clearSessionLockState(uid: string, storage?: Storage): void {
  const store = getStorage(storage);
  if (!store) return;
  try {
    store.removeItem(lockStateKeyForUser(uid));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Purges all user-specific and preference keys from localStorage and sessionStorage.
 * Preserves only the non-sensitive `spendly_theme` visual setting.
 */
export function clearAllUserLocalStorage(
  localStore?: Storage,
  sessionStore?: Storage
): void {
  const ls = getStorage(localStore);
  if (ls) {
    try {
      for (const key of EXACT_LOCAL_KEYS_TO_CLEAR) {
        ls.removeItem(key);
      }
      const keysToRemove: string[] = [];
      for (let i = 0; i < ls.length; i++) {
        const key = ls.key(i);
        if (!key) continue;
        if (PREFIXES_TO_CLEAR.some((prefix) => key.startsWith(prefix))) {
          keysToRemove.push(key);
        }
      }
      for (const key of keysToRemove) {
        ls.removeItem(key);
      }
    } catch {
      // Ignore storage errors
    }
  }

  const ss =
    sessionStore ??
    (typeof window !== 'undefined' && window.sessionStorage ? window.sessionStorage : null);
  if (ss) {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < ss.length; i++) {
        const key = ss.key(i);
        if (!key) continue;
        if (key.startsWith('spendly_')) {
          keysToRemove.push(key);
        }
      }
      for (const key of keysToRemove) {
        ss.removeItem(key);
      }
    } catch {
      // Ignore storage errors
    }
  }
}

const JUST_SIGNED_OUT_SESSION_KEY = 'spendly_just_signed_out';

export function markJustSignedOut(): void {
  if (typeof window === 'undefined' || !window.sessionStorage) return;
  try {
    window.sessionStorage.setItem(JUST_SIGNED_OUT_SESSION_KEY, '1');
  } catch {
    // Ignore storage errors
  }
}

export function consumeJustSignedOut(): boolean {
  if (typeof window === 'undefined' || !window.sessionStorage) return false;
  try {
    const flag = window.sessionStorage.getItem(JUST_SIGNED_OUT_SESSION_KEY);
    if (flag === '1') {
      window.sessionStorage.removeItem(JUST_SIGNED_OUT_SESSION_KEY);
      return true;
    }
  } catch {
    // Ignore storage errors
  }
  return false;
}

export function mapReauthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: string }).code)
      : '';

  switch (code) {
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect password. Please try again.';
    case 'auth/too-many-requests':
      return 'Too many verification attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Internet connection required to verify your identity.';
    case 'auth/popup-blocked':
      return 'Verification popup was blocked by your browser. Please allow popups and try again.';
    case 'auth/unauthorized-domain':
      return 'This app domain is not authorized for sign-in yet. Add this domain under Firebase Console → Authentication → Authorized domains.';
    case 'auth/operation-not-supported-in-this-environment':
      return 'Verification popup is blocked in this browser mode. Please open Spendly in Chrome or Safari.';
    case 'auth/web-storage-unsupported':
      return 'Browser cookies or storage are disabled. Please enable cookies and try again.';
    case 'auth/user-mismatch':
      return 'Please select the same Google account you are currently signed in with.';
    case 'auth/user-token-expired':
    case 'auth/requires-recent-login':
      return 'Your session expired. Please sign out and sign in again to continue.';
    default:
      return 'Unable to verify your identity right now. Please try again.';
  }
}
