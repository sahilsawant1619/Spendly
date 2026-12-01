import React from 'react';
import { signOut } from 'firebase/auth';
import { AlertTriangle, LogOut, RefreshCw } from 'lucide-react';
import {
  AppErrorCategory,
  auth,
  clearLocalFirestoreCache,
  SafeFirestoreError,
} from '../../firebase';
import { clearAllUserLocalStorage, markJustSignedOut } from '../../utils/privacy';

interface ErrorBoundaryState {
  hasError: boolean;
  category: AppErrorCategory;
  devMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, category: 'generic', devMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let category: AppErrorCategory = 'generic';
    if (error instanceof SafeFirestoreError) {
      category = error.category;
    } else {
      const msg = error.message || '';
      if (msg.includes('Quota exceeded') || msg.includes('resource-exhausted')) {
        category = 'quota';
      } else if (msg.includes('the client is offline') || msg.includes('unavailable')) {
        category = 'offline';
      } else if (msg.includes('permission-denied') || msg.includes('Missing or insufficient permissions')) {
        category = 'permission';
      }
    }

    return {
      hasError: true,
      category,
      devMessage: import.meta.env.DEV ? error.message || 'Unexpected error' : '',
    };
  }

  componentDidCatch(error: Error): void {
    if (import.meta.env.DEV) {
      console.error('ErrorBoundary caught error:', error);
    }
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const { category, devMessage } = this.state;

    const title =
      category === 'quota'
        ? 'Usage Limit Reached'
        : category === 'offline'
        ? 'Unable to Connect'
        : category === 'permission'
        ? 'Session Verification Needed'
        : 'Something went wrong';

    const description =
      category === 'quota'
        ? 'Spendly has temporarily reached its service limit. Please try again later.'
        : category === 'offline'
        ? 'Your browser could not reach the cloud sync service. Please check your internet connection and try again.'
        : category === 'permission'
        ? 'Your session could not be verified for this action. Reload or sign in again to continue.'
        : 'Spendly encountered an unexpected error. You can reload the app or sign out to reset your session.';

    return (
      <div className="min-h-screen bg-[#F8F9F7] dark:bg-[#0E1210] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-[#151B17] rounded-2xl border border-[#EAECE8] dark:border-[#263029] p-6 space-y-4 shadow-sm">
          <div className="w-11 h-11 rounded-xl bg-[#FDF2F2] dark:bg-[#2F1A1D] flex items-center justify-center">
            <AlertTriangle className="w-5 h-5 text-[#DC2626] dark:text-[#F87171]" />
          </div>

          <div>
            <h1 className="font-display text-lg font-bold text-[#181C19] dark:text-[#EDF2EE]">
              {title}
            </h1>
            <p className="text-sm text-[#555F57] dark:text-[#A3B0A7] mt-1 leading-relaxed">
              {description}
            </p>
          </div>

          {import.meta.env.DEV && devMessage && (
            <div className="p-3 rounded-xl bg-[#FAFBF9] dark:bg-[#1B231E] border border-[#EAECE8] dark:border-[#252E28] text-xs font-mono text-[#4A554D] dark:text-[#96A399] break-words">
              {devMessage}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#144E2D] hover:bg-[#0E3A21] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Reload Spendly</span>
            </button>

            <button
              type="button"
              onClick={async () => {
                try {
                  clearAllUserLocalStorage();
                  markJustSignedOut();
                  await signOut(auth);
                  await Promise.race([
                    clearLocalFirestoreCache(),
                    new Promise<void>((resolve) => window.setTimeout(resolve, 1500)),
                  ]);
                } finally {
                  window.location.reload();
                }
              }}
              className="py-2.5 px-4 rounded-xl border border-[#E2E6E0] dark:border-[#2A342D] text-sm font-semibold text-[#181C19] dark:text-[#EDF2EE] hover:bg-[#F4F6F3] dark:hover:bg-[#1E2621] flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
