import {
  Auth,
  AuthProvider,
  getRedirectResult,
  GoogleAuthProvider,
  reauthenticateWithPopup,
  reauthenticateWithRedirect,
  signInWithPopup,
  signInWithRedirect,
  User,
  UserCredential,
} from 'firebase/auth';

export function isEmbeddedIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function isInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /FBAN|FBAV|Instagram|Line\/|MicroMessenger|Snapchat|Twitter|LinkedInApp|BytedanceWebview|TikTok/i.test(
    ua
  );
}

export function extractAuthErrorCode(err: unknown): string {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    return String((err as { code: unknown }).code || '');
  }
  return '';
}

export function isPopupCancelledError(err: unknown): boolean {
  const code = extractAuthErrorCode(err);
  return code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request';
}

export function shouldFallbackToRedirect(err: unknown): boolean {
  const code = extractAuthErrorCode(err);
  return (
    code === 'auth/popup-blocked' ||
    code === 'auth/operation-not-supported-in-this-environment' ||
    code === 'auth/web-storage-unsupported'
  );
}

export function mapAuthError(err: unknown, fallback = 'Authentication failed. Please try again.'): string {
  const code = extractAuthErrorCode(err);

  switch (code) {
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not currently enabled. Please use Continue with Google.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please check your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account already exists with this email. Try signing in or resetting your password.';
    case 'auth/weak-password':
      return 'Please choose a stronger password with at least 8 characters.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact support if you need help.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using a different sign-in method. Please sign in with that method.';
    case 'auth/credential-already-in-use':
      return 'This Google account is already linked to another user.';
    case 'auth/unauthorized-domain':
      return 'This app domain is not authorized in Firebase Auth yet. Add this domain under Firebase Console → Authentication → Settings → Authorized domains.';
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser. Please allow popups for this site or open Spendly in Chrome/Safari.';
    case 'auth/operation-not-supported-in-this-environment':
      return isInAppBrowser()
        ? 'Google Sign-In is blocked inside in-app browsers. Tap the menu (•••) and open Spendly in Chrome or Safari.'
        : 'Sign-in popup is not supported in this browser mode (such as strict private browsing). Please use standard Chrome/Safari or email sign-in.';
    case 'auth/web-storage-unsupported':
      return 'Browser cookies or storage are blocked. Please enable cookies and site data to sign in.';
    case 'auth/network-request-failed':
      return 'Network error while contacting authentication service. Check your internet connection and try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a minute before trying again.';
    case 'auth/invalid-api-key':
    case 'auth/app-not-authorized':
      return 'Authentication configuration mismatch. Please verify your Firebase Web App credentials.';
    case 'auth/internal-error':
      return 'Temporary authentication service error. Please try again in a moment.';
    default:
      return fallback;
  }
}

export function prepareGoogleAccountSelector(provider: GoogleAuthProvider): void {
  provider.setCustomParameters({ prompt: 'select_account' });
}

/**
 * Signs in with Google while always showing the account selector (`prompt: select_account`).
 * Uses popup first (required inside iFrames and fast on desktop/mobile), and automatically falls back
 * to redirect sign-in on standalone mobile/PWA browsers if the browser blocks popups.
 */
export async function signInWithGoogleSmart(
  auth: Auth,
  provider: GoogleAuthProvider
): Promise<UserCredential | null> {
  prepareGoogleAccountSelector(provider);

  try {
    return await signInWithPopup(auth, provider);
  } catch (err) {
    if (shouldFallbackToRedirect(err) && !isEmbeddedIframe()) {
      await signInWithRedirect(auth, provider as AuthProvider);
      return null;
    }
    throw err;
  }
}

/**
 * Re-authenticates the active user with Google, always prompting the account selector.
 * Falls back to redirect if popup is blocked outside an iframe.
 */
export async function reauthenticateWithGoogleSmart(
  user: User,
  provider: GoogleAuthProvider
): Promise<UserCredential | null> {
  prepareGoogleAccountSelector(provider);

  try {
    return await reauthenticateWithPopup(user, provider);
  } catch (err) {
    if (shouldFallbackToRedirect(err) && !isEmbeddedIframe()) {
      await reauthenticateWithRedirect(user, provider as AuthProvider);
      return null;
    }
    throw err;
  }
}

export interface RedirectConsumeResult {
  error: string | null;
  reauthenticatedUid: string | null;
}

/**
 * Resolves any pending Firebase redirect sign-in or re-authentication result on page load.
 * Never throws; returns an optional user-friendly error message and reauthenticated UID.
 */
export async function consumePendingAuthRedirect(auth: Auth): Promise<RedirectConsumeResult> {
  try {
    const result = await getRedirectResult(auth);
    if (result?.operationType === 'reauthenticate' && result.user?.uid) {
      return { error: null, reauthenticatedUid: result.user.uid };
    }
    return { error: null, reauthenticatedUid: null };
  } catch (err) {
    if (isPopupCancelledError(err)) {
      return { error: null, reauthenticatedUid: null };
    }
    return {
      error: mapAuthError(err, 'Google sign-in could not be completed. Please try again.'),
      reauthenticatedUid: null,
    };
  }
}
