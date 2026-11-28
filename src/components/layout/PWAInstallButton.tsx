import React, { useState } from 'react';
import { Download, PlusSquare, Share, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { canInstallNative, canShowIOSGuide, isInstalled, promptInstall } = usePWAInstall();
  const [iosGuideOpen, setIosGuideOpen] = useState(false);

  if (isInstalled || (!canInstallNative && !canShowIOSGuide)) {
    return null;
  }

  const handleClick = async () => {
    if (canInstallNative) {
      await promptInstall();
      return;
    }
    if (canShowIOSGuide) {
      setIosGuideOpen(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        aria-label="Install Spendly app"
        title="Install Spendly for offline access"
        className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-full bg-[#E7F1E9] hover:bg-[#D8EAD9] dark:bg-[#1A3323] dark:hover:bg-[#22422E] text-[#144E2D] dark:text-[#6EE7B7] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden sm:inline">Install App</span>
      </button>

      {iosGuideOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-4"
          onClick={() => setIosGuideOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Install Spendly on iPhone or iPad"
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-[#151B17] rounded-2xl border border-[#EAECE8] dark:border-[#242D27] p-5 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-[#181C19] dark:text-[#EDF2EE]">
                  Install Spendly
                </h2>
                <p className="text-xs text-[#647067] dark:text-[#96A399] mt-0.5">
                  Launch Spendly directly from your home screen, even when offline.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIosGuideOpen(false)}
                aria-label="Close install instructions"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5B645D] hover:bg-[#F2F5F2] dark:hover:bg-[#1F2722] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="space-y-3 text-xs sm:text-[13px] text-[#2D332F] dark:text-[#D5DFD8]">
              <li className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-lg bg-[#E7F1E9] dark:bg-[#1A3323] text-[#144E2D] dark:text-[#6EE7B7] flex items-center justify-center shrink-0">
                  <Share className="w-3.5 h-3.5" />
                </span>
                <span>
                  Tap the <strong className="font-semibold">Share</strong> button in Safari&apos;s toolbar.
                </span>
              </li>
              <li className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-lg bg-[#E7F1E9] dark:bg-[#1A3323] text-[#144E2D] dark:text-[#6EE7B7] flex items-center justify-center shrink-0">
                  <PlusSquare className="w-3.5 h-3.5" />
                </span>
                <span>
                  Scroll down and tap <strong className="font-semibold">Add to Home Screen</strong>.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setIosGuideOpen(false)}
              className="w-full h-10 rounded-xl bg-[#144E2D] hover:bg-[#0E3A21] dark:bg-[#1E6B3F] text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
