import React, { useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { auth, googleProvider } from '../../firebase';
import { SpendlyLogo } from '../layout/Sidebar';

type AuthMode = 'signin' | 'signup' | 'reset';

interface PasswordStrength {
  score: 1 | 2 | 3 | 4;
  label: 'Weak' | 'Fair' | 'Good' | 'Strong';
  barColor: string;
  textColor: string;
}

function evaluatePasswordStrength(pw: string): PasswordStrength {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (pw.length >= 12) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;

  if (pw.length < 8 || score <= 1) {
    return {
      score: 1,
      label: 'Weak',
      barColor: 'bg-[#DC2626]',
      textColor: 'text-[#DC2626] dark:text-[#F87171]',
    };
  }
  if (score === 2) {
    return {
      score: 2,
      label: 'Fair',
      barColor: 'bg-[#D97706]',
      textColor: 'text-[#D97706] dark:text-[#FBBF24]',
    };
  }
  if (score === 3 || score === 4) {
    return {
      score: 3,
      label: 'Good',
      barColor: 'bg-[#16A34A]',
      textColor: 'text-[#15803D] dark:text-[#4ADE80]',
    };
  }
  return {
    score: 4,
    label: 'Strong',
    barColor: 'bg-[#144E2D] dark:bg-[#34D399]',
    textColor: 'text-[#144E2D] dark:text-[#6EE7B7]',
  };
}

function mapAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: string }).code)
      : '';

  switch (code) {
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not currently available. Please use Continue with Google above.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please check your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'Unable to create an account with this email. If you already registered, try signing in or resetting your password.';
    case 'auth/weak-password':
      return 'Please choose a stronger password with at least 8 characters.';
    case 'auth/account-exists-with-different-credential':
      return 'Please sign in using the method previously linked to this email address.';
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser. Please allow popups for this site and try again.';
    case 'auth/network-request-failed':
      return 'Network error while contacting authentication service. Please check your connection.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment before trying again.';
    default:
      return 'Authentication failed. Please try again.';
  }
}

export const AuthScreen: React.FC = () => {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (!error) return;
    const timer = window.setTimeout(() => {
      setError(null);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [error]);

  const handleGoogleSignIn = async () => {
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: string }).code)
          : '';
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setError(mapAuthError(err));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    if (mode === 'reset') {
      setLoading(true);
      try {
        await sendPasswordResetEmail(auth, email.trim());
        setInfo('If an account exists for that email, a password reset link has been sent.');
      } catch (err) {
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code: string }).code)
            : '';
        if (code === 'auth/user-not-found') {
          // Avoid leaking whether an email is registered
          setInfo('If an account exists for that email, a password reset link has been sent.');
        } else {
          setError(mapAuthError(err));
        }
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === 'signup') {
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
    } else if (password.length < 6) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (name.trim()) {
          await updateProfile(cred.user, { displayName: name.trim() });
        }
        await sendEmailVerification(cred.user);
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9F7] dark:bg-[#0E1210] flex flex-col justify-center items-center px-3.5 sm:px-4 py-6 sm:py-10">
      <div className="w-full max-w-[430px] space-y-5 sm:space-y-6">
        <div className="flex flex-col items-center text-center">
          <SpendlyLogo />
          <p className="text-sm text-[#647067] dark:text-[#96A399] mt-2">
            Know where your money goes.
          </p>
        </div>

        <div className="bg-white dark:bg-[#141A16] rounded-2xl border border-[#EAECE8] dark:border-[#232B25] p-5 sm:p-7 shadow-xs space-y-4 sm:space-y-5">
          <div>
            <h1 className="font-display text-xl font-bold text-[#181C19] dark:text-[#EDF2EE]">
              {mode === 'signin'
                ? 'Sign in to your account'
                : mode === 'signup'
                ? 'Create your Spendly account'
                : 'Reset your password'}
            </h1>
            <p className="text-xs text-[#647067] dark:text-[#96A399] mt-1">
              {mode === 'signin'
                ? 'Your transactions, budgets, and goals sync securely across devices.'
                : mode === 'signup'
                ? 'Private personal finance tracking backed by Cloud Firestore.'
                : 'Enter your email address and we will send you a reset link.'}
            </p>
          </div>

          {/* Google Sign-In */}
          {mode !== 'reset' && (
            <>
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="w-full h-11 px-4 rounded-xl bg-white dark:bg-[#1A221D] border border-[#DCE1DA] dark:border-[#2C362F] hover:bg-[#F5F7F4] dark:hover:bg-[#222C26] text-sm font-semibold text-[#181C19] dark:text-[#EDF2EE] flex items-center justify-center gap-3 transition-colors cursor-pointer disabled:opacity-60"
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
                <span>Continue with Google</span>
              </button>

              <div className="relative flex items-center">
                <div className="flex-1 border-t border-[#EAECE8] dark:border-[#242D27]" />
                <span className="px-3 text-[11px] font-medium text-[#7A847C] dark:text-[#8E9B92]">
                  or with email
                </span>
                <div className="flex-1 border-t border-[#EAECE8] dark:border-[#242D27]" />
              </div>
            </>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-[#FDF2F2] dark:bg-[#2F1A1D] border border-[#F3D1D3] dark:border-[#492227] flex items-start gap-2.5 text-xs text-[#DC2626] dark:text-[#F87171]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{error}</span>
            </div>
          )}

          {info && (
            <div className="p-3 rounded-xl bg-[#EAF4EC] dark:bg-[#15291D] border border-[#CBE4D0] dark:border-[#22422E] flex items-start gap-2.5 text-xs text-[#144E2D] dark:text-[#6EE7B7]">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{info}</span>
            </div>
          )}

          <form onSubmit={handleEmailSubmit} className="space-y-3.5">
            {mode === 'signup' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="block text-xs font-semibold text-[#4D574F] dark:text-[#A3B0A7] mb-1.5"
                >
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#7A847C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-name"
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="Shubham"
                    className="w-full h-11 sm:h-10 pl-10 pr-3.5 rounded-xl bg-[#FAFBF9] dark:bg-[#1B231E] border border-[#E2E6E0] dark:border-[#2A342D] text-base sm:text-sm text-[#181C19] dark:text-[#EDF2EE] focus:outline-none focus:border-[#144E2D]"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-semibold text-[#4D574F] dark:text-[#A3B0A7] mb-1.5"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#7A847C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="you@example.com"
                  className="w-full h-11 sm:h-10 pl-10 pr-3.5 rounded-xl bg-[#FAFBF9] dark:bg-[#1B231E] border border-[#E2E6E0] dark:border-[#2A342D] text-base sm:text-sm text-[#181C19] dark:text-[#EDF2EE] focus:outline-none focus:border-[#144E2D]"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="auth-password"
                    className="block text-xs font-semibold text-[#4D574F] dark:text-[#A3B0A7]"
                  >
                    Password
                  </label>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('reset');
                        setError(null);
                        setInfo(null);
                      }}
                      className="text-xs font-medium text-[#144E2D] dark:text-[#6EE7B7] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#7A847C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="••••••••"
                    className="w-full h-11 sm:h-10 pl-10 pr-11 rounded-xl bg-[#FAFBF9] dark:bg-[#1B231E] border border-[#E2E6E0] dark:border-[#2A342D] text-base sm:text-sm text-[#181C19] dark:text-[#EDF2EE] focus:outline-none focus:border-[#144E2D]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-lg text-[#7A847C] hover:text-[#181C19] dark:hover:text-white cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {mode === 'signup' && password.length > 0 && (() => {
                  const strength = evaluatePasswordStrength(password);
                  return (
                    <div className="mt-2 space-y-1">
                      <div className="grid grid-cols-4 gap-1">
                        {[1, 2, 3, 4].map((step) => (
                          <div
                            key={step}
                            className={`h-1 rounded-full transition-colors ${
                              step <= strength.score
                                ? strength.barColor
                                : 'bg-[#E6EAE4] dark:bg-[#242D27]'
                            }`}
                          />
                        ))}
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#647067] dark:text-[#96A399]">
                          Use 8+ chars with letters &amp; numbers
                        </span>
                        <span className={`font-semibold ${strength.textColor}`}>
                          {strength.label}
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl bg-[#144E2D] hover:bg-[#0E3A21] dark:bg-[#1E6B3F] dark:hover:bg-[#185733] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {loading
                ? 'Please wait...'
                : mode === 'signin'
                ? 'Sign In'
                : mode === 'signup'
                ? 'Create Account'
                : 'Send Reset Link'}
            </button>
          </form>

          <div className="pt-2 border-t border-[#F0F2EF] dark:border-[#1F2722] text-center text-xs text-[#647067] dark:text-[#96A399]">
            {mode === 'signin' ? (
              <>
                New to Spendly?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setError(null);
                    setInfo(null);
                  }}
                  className="font-semibold text-[#144E2D] dark:text-[#6EE7B7] hover:underline cursor-pointer"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setError(null);
                    setInfo(null);
                  }}
                  className="font-semibold text-[#144E2D] dark:text-[#6EE7B7] hover:underline cursor-pointer"
                >
                  Sign in
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
