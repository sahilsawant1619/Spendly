import React, { useEffect, useRef, useState } from 'react';
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  User,
} from 'firebase/auth';
import { AlertCircle, Eye, EyeOff, Lock, LogOut, ShieldCheck } from 'lucide-react';
import { googleProvider } from '../../firebase';
import { isPopupCancelledError, reauthenticateWithGoogleSmart } from '../../utils/authHelpers';
import { mapReauthError } from '../../utils/privacy';
import { SpendlyLogo } from '../layout/Sidebar';

interface SessionLockScreenProps {
  user: User;
  initialError?: string | null;
  onClearInitialError?: () => void;
  onUnlocked: () => void;
  onSignOut: () => void;
}

export const SessionLockScreen: React.FC<SessionLockScreenProps> = ({
  user,
  initialError = null,
  onClearInitialError,
  onUnlocked,
  onSignOut,
}) => {
  const providerIds = user.providerData.map((p) => p.providerId);
  const hasPasswordProvider = providerIds.includes('password');
  const hasGoogleProvider = providerIds.includes('google.com');

  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const authInFlightRef = useRef(false);

  useEffect(() => {
    if (initialError) {
      setError(initialError);
    }
  }, [initialError]);

  const handlePasswordUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authInFlightRef.current) return;
    if (!user.email) {
      setError('No email address is associated with this account.');
      return;
    }
    if (!password) {
      setError('Please enter your account password to unlock.');
      return;
    }

    authInFlightRef.current = true;
    setBusy(true);
    setError(null);
    onClearInitialError?.();
    try {
      const credential = EmailAuthProvider.credential(user.email, password);
      await reauthenticateWithCredential(user, credential);
      setPassword('');
      onUnlocked();
    } catch (err) {
      setError(mapReauthError(err));
    } finally {
      authInFlightRef.current = false;
      setBusy(false);
    }
  };

  const handleGoogleUnlock = async () => {
    if (authInFlightRef.current) return;
    authInFlightRef.current = true;
    setBusy(true);
    setError(null);
    onClearInitialError?.();
    try {
      const result = await reauthenticateWithGoogleSmart(user, googleProvider);
      if (result) {
        onUnlocked();
      }
    } catch (err) {
      if (!isPopupCancelledError(err)) {
        setError(mapReauthError(err));
      }
    } finally {
      authInFlightRef.current = false;
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9F7] dark:bg-[#0E1210] flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-[430px] space-y-6">
        <div className="flex justify-center">
          <SpendlyLogo />
        </div>

        <div className="bg-white dark:bg-[#141A16] rounded-2xl border border-[#EAECE8] dark:border-[#232B25] p-6 sm:p-7 space-y-5 shadow-xs">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#E7F1E9] dark:bg-[#1A3323] flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5 text-[#144E2D] dark:text-[#6EE7B7]" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-bold text-[#181C19] dark:text-[#EDF2EE] leading-tight">
                Session locked
              </h1>
              <p className="text-xs sm:text-sm text-[#555F57] dark:text-[#A3B0A7] mt-1 leading-relaxed">
                Your screen was locked due to inactivity. You are still signed in on this device
                {user.email ? (
                  <>
                    {' '}
                    as{' '}
                    <strong className="text-[#181C19] dark:text-[#EDF2EE] break-all">
                      {user.email}
                    </strong>
                  </>
                ) : null}
                .
              </p>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#F4F6F3] dark:bg-[#19211C] border border-[#E6EAE4] dark:border-[#263029] flex items-center gap-2.5 text-xs text-[#4D574F] dark:text-[#A3B0A7]">
            <ShieldCheck className="w-4 h-4 text-[#144E2D] dark:text-[#6EE7B7] shrink-0" />
            <span>Re-verify your account to reveal balances and transactions.</span>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-[#FDF2F2] dark:bg-[#2F1A1D] border border-[#F3D1D3] dark:border-[#492227] flex items-start gap-2 text-xs text-[#DC2626] dark:text-[#F87171]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {hasPasswordProvider && (
            <form onSubmit={handlePasswordUnlock} className="space-y-3">
              <div>
                <label
                  htmlFor="lock-screen-password"
                  className="block text-xs font-semibold text-[#4D574F] dark:text-[#A3B0A7] mb-1.5"
                >
                  Account Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#7A847C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="lock-screen-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    autoFocus
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="Enter your password"
                    className="w-full h-11 sm:h-10 pl-10 pr-11 rounded-xl bg-[#FAFBF9] dark:bg-[#1B231E] border border-[#E2E6E0] dark:border-[#2A342D] text-base sm:text-sm text-[#181C19] dark:text-[#EDF2EE] focus:outline-none focus:border-[#144E2D]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-lg text-[#7A847C] hover:text-[#181C19] dark:hover:text-white cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full h-11 rounded-xl bg-[#144E2D] hover:bg-[#0E3A21] dark:bg-[#1E6B3F] dark:hover:bg-[#185733] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                {busy ? 'Verifying...' : 'Unlock Session'}
              </button>
            </form>
          )}

          {hasGoogleProvider && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleGoogleUnlock()}
              className={`w-full h-11 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-3 transition-colors cursor-pointer disabled:opacity-60 ${
                hasPasswordProvider
                  ? 'bg-white dark:bg-[#1A221D] border border-[#DCE1DA] dark:border-[#2C362F] hover:bg-[#F5F7F4] dark:hover:bg-[#222C26] text-[#181C19] dark:text-[#EDF2EE]'
                  : 'bg-[#144E2D] hover:bg-[#0E3A21] dark:bg-[#1E6B3F] dark:hover:bg-[#185733] text-white'
              }`}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.3 0 6.08-1.09 8.11-2.96l-3.88-3.05c-1.09.73-2.48 1.16-4.23 1.16-3.25 0-6.01-2.19-7-5.14H1.01v3.14C3.03 21.15 7.18 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5 14.01c-.25-.73-.39-1.52-.39-2.32s.14-1.59.39-2.32V6.23H1.01A11.99 11.99 0 0 0 0 11.69c0 1.93.46 3.76 1.01 5.46l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.18 0 3.03 2.85 1.01 6.23l3.99 3.14c.99-2.95 3.75-5.14 7-5.14Z"
                />
              </svg>
              <span>{busy ? 'Verifying...' : 'Verify with Google to Unlock'}</span>
            </button>
          )}

          {!hasPasswordProvider && !hasGoogleProvider && (
            <p className="text-xs text-[#647067] dark:text-[#96A399]">
              Please sign out and sign in again to resume your session.
            </p>
          )}

          <div className="pt-3 border-t border-[#F0F2EF] dark:border-[#1F2722] flex justify-center">
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#647067] hover:text-[#DC2626] dark:text-[#96A399] dark:hover:text-[#F87171] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out completely</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
