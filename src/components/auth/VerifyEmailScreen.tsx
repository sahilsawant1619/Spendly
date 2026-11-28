import React, { useEffect, useState } from 'react';
import { sendEmailVerification, signInWithPopup, signOut, User } from 'firebase/auth';
import { CheckCircle2, LogOut, MailCheck, RefreshCw } from 'lucide-react';
import { auth, googleProvider } from '../../firebase';
import { clearAllUserLocalStorage } from '../../utils/privacy';
import { SpendlyLogo } from '../layout/Sidebar';

function mapVerifyError(err: unknown, fallback: string): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: string }).code)
      : '';

  switch (code) {
    case 'auth/too-many-requests':
      return 'Too many requests. Please wait a minute before trying again.';
    case 'auth/network-request-failed':
      return 'Unable to reach verification service. Please check your internet connection.';
    case 'auth/user-token-expired':
    case 'auth/requires-recent-login':
      return 'Your session expired. Please sign out and sign in again.';
    default:
      return fallback;
  }
}

interface VerifyEmailScreenProps {
  user: User;
  onVerified: () => void;
}

export const VerifyEmailScreen: React.FC<VerifyEmailScreenProps> = ({
  user,
  onVerified,
}) => {
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!error) return;
    const timer = window.setTimeout(() => {
      setError(null);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [error]);

  useEffect(() => {
    if (!status) return;
    const timer = window.setTimeout(() => {
      setStatus(null);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [status]);

  const handleCheckVerified = async () => {
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      await user.reload();
      if (auth.currentUser?.emailVerified) {
        await auth.currentUser.getIdToken(true);
        onVerified();
      } else {
        setError('Your email is not verified yet. Please click the link we sent to your inbox.');
      }
    } catch (err) {
      setError(mapVerifyError(err, 'Unable to refresh verification status. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      await sendEmailVerification(user);
      setStatus(`Verification email resent to ${user.email}.`);
    } catch (err) {
      setError(mapVerifyError(err, 'Unable to send verification email right now. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const handleSwitchGoogle = async () => {
    setBusy(true);
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: string }).code)
          : '';
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setError('Google sign-in could not be completed. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9F7] dark:bg-[#0E1210] flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-[440px] space-y-6">
        <div className="flex justify-center">
          <SpendlyLogo />
        </div>

        <div className="bg-white dark:bg-[#141A16] rounded-2xl border border-[#EAECE8] dark:border-[#232B25] p-6 sm:p-7 space-y-4">
          <div className="w-11 h-11 rounded-xl bg-[#E7F1E9] dark:bg-[#1A3323] flex items-center justify-center">
            <MailCheck className="w-5 h-5 text-[#144E2D] dark:text-[#6EE7B7]" />
          </div>

          <div>
            <h1 className="font-display text-xl font-bold text-[#181C19] dark:text-[#EDF2EE]">
              Verify your email to continue
            </h1>
            <p className="text-sm text-[#555F57] dark:text-[#A3B0A7] mt-1 leading-relaxed">
              We sent a verification link to{' '}
              <strong className="text-[#181C19] dark:text-[#EDF2EE]">{user.email}</strong>.
              Confirm your email address to get started with your account.
            </p>
          </div>

          {status && (
            <div className="p-3 rounded-xl bg-[#EAF4EC] dark:bg-[#15291D] text-xs text-[#144E2D] dark:text-[#6EE7B7] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{status}</span>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-[#FDF2F2] dark:bg-[#2F1A1D] text-xs text-[#DC2626] dark:text-[#F87171]">
              {error}
            </div>
          )}

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              disabled={busy}
              onClick={handleCheckVerified}
              className="w-full h-11 sm:h-10 rounded-xl bg-[#144E2D] hover:bg-[#0E3A21] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className="w-4 h-4" />
              <span>I&apos;ve Verified — Continue</span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={handleResend}
              className="w-full h-11 sm:h-10 rounded-xl border border-[#E2E6E0] dark:border-[#2A342D] text-sm font-semibold text-[#181C19] dark:text-[#EDF2EE] hover:bg-[#F4F6F3] dark:hover:bg-[#1E2621] cursor-pointer disabled:opacity-60"
            >
              Resend Verification Email
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={handleSwitchGoogle}
              className="w-full h-11 sm:h-10 rounded-xl bg-[#EFF5F0] dark:bg-[#1A2A20] text-[#144E2D] dark:text-[#6EE7B7] text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              Continue with Google instead
            </button>
          </div>

          <div className="pt-3 border-t border-[#F0F2EF] dark:border-[#1F2722] flex justify-center">
            <button
              type="button"
              onClick={() => {
                clearAllUserLocalStorage();
                void signOut(auth);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#647067] hover:text-[#DC2626] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
