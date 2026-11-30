import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { Check, Lightbulb, TrendingUp } from 'lucide-react';
import {
  Category,
  CurrencyCode,
  PaymentMethod,
  TransactionType,
} from '../../types/finance';
import { getCategoryMeta } from '../../utils/categories';
import { useDiscreetMode } from '../../utils/discreetContext';
import { formatShortDate, formatSignedCurrency } from '../../utils/finance';

export interface CompletedTransactionReceipt {
  title: string;
  amount: number;
  type: TransactionType;
  category: Category;
  date: string;
  paymentMethod: PaymentMethod;
  notes?: string;
  recordedAt: number;
  tagline: string;
  phase: 'processing' | 'confirmed' | 'details';
}

interface TransactionSuccessOverlayProps {
  receipt: CompletedTransactionReceipt | null;
  currency: CurrencyCode;
  isOnline?: boolean;
  onDone: () => void;
}

const BURST_ANGLES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

const SPARKLE_MOTES = [
  { x: -46, y: -34, size: 11, delay: 0.2, tone: 'gold' as const },
  { x: 48, y: -26, size: 9, delay: 0.32, tone: 'emerald' as const },
  { x: -42, y: 36, size: 8, delay: 0.4, tone: 'emerald' as const },
  { x: 44, y: 34, size: 10, delay: 0.26, tone: 'gold' as const },
];

const EXPENSE_TAGLINES: string[] = [
  'Tracking every spend is the first step to owning your budget.',
  'Small expenses logged today prevent big surprises at month-end.',
  'Clarity over your spending gives you control over your future.',
  'Every rupee accounted for is a smarter financial decision.',
  'Awareness turns everyday spending into intentional choices.',
  'Consistent tracking builds effortless financial discipline.',
  'Know where your money goes so you can tell it where to grow.',
  'Mindful spending today funds tomorrow’s biggest goals.',
  'Great budgets aren’t restrictive — they’re simply transparent.',
  'You can’t improve what you don’t measure. Nice job logging!',
  'One logged expense at a time keeps your savings on track.',
  'Financial confidence starts with honest daily tracking.',
];

const INCOME_TAGLINES: string[] = [
  'Every income milestone brings your savings goals closer.',
  'Pay yourself first — consider setting aside a slice for your goals.',
  'Steady inflows and smart tracking build lasting financial freedom.',
  'Great momentum! Put this income to work with purpose.',
  'Building wealth starts with capturing every earning cleanly.',
  'Your future self will thank you for saving a share of today’s win.',
  'Strong cash flow is the fuel behind every financial goal.',
  'Celebrate the inflow, plan the allocation, watch your balance grow.',
  'Every earning logged keeps your savings rate crystal clear.',
  'Consistency compounds — keep stacking these wins.',
  'Smart money habits turn good income into real security.',
  'Another step forward — stay disciplined and let your savings grow.',
];

function getDeckKey(type: TransactionType): string {
  return `spendly_tagline_deck_${type}`;
}

export function pickNextFinanceTagline(type: TransactionType): string {
  const pool = type === 'income' ? INCOME_TAGLINES : EXPENSE_TAGLINES;
  const key = getDeckKey(type);

  let remaining: number[] = [];
  let lastIndex: number | null = null;

  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as { remaining?: number[]; last?: number };
      if (Array.isArray(parsed.remaining)) {
        remaining = parsed.remaining.filter(
          (i): i is number => typeof i === 'number' && i >= 0 && i < pool.length
        );
      }
      if (typeof parsed.last === 'number') {
        lastIndex = parsed.last;
      }
    }
  } catch {
    // Ignore storage errors
  }

  // Refill & Fisher-Yates shuffle when deck is empty, avoiding immediate repeat of last shown line
  if (remaining.length === 0) {
    remaining = pool.map((_, idx) => idx);
    for (let i = remaining.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
    }
    if (lastIndex !== null && remaining.length > 1 && remaining[0] === lastIndex) {
      [remaining[0], remaining[remaining.length - 1]] = [
        remaining[remaining.length - 1],
        remaining[0],
      ];
    }
  }

  const chosen = remaining.shift() ?? 0;

  try {
    localStorage.setItem(key, JSON.stringify({ remaining, last: chosen }));
  } catch {
    // Ignore storage errors
  }

  return pool[chosen];
}

function formatRecordedTime(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(timestamp));
  } catch {
    return '';
  }
}

export const TransactionSuccessOverlay: React.FC<TransactionSuccessOverlayProps> = React.memo(({
  receipt,
  currency,
  isOnline = true,
  onDone,
}) => {
  useDiscreetMode();
  const [showSavedPopup, setShowSavedPopup] = useState(false);

  // Lock background scroll while overlay is open
  useEffect(() => {
    if (!receipt) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [Boolean(receipt)]);

  // Subtle mobile haptic pulse when confirmation checkmark pops
  useEffect(() => {
    if (receipt?.phase !== 'confirmed') return;
    try {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate([16, 36, 20]);
      }
    } catch {
      // Ignore vibration errors
    }
  }, [receipt?.phase]);

  // Show floating "Saved to your Spendly account" pop-up for 2 seconds when details appear
  useEffect(() => {
    if (receipt?.phase !== 'details') {
      setShowSavedPopup(false);
      return;
    }
    setShowSavedPopup(true);
    const timer = window.setTimeout(() => {
      setShowSavedPopup(false);
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [receipt?.phase, receipt?.recordedAt]);

  // Allow Enter or Escape to finish once details are visible
  useEffect(() => {
    if (receipt?.phase !== 'details') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        onDone();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [receipt?.phase, onDone]);

  const meta = receipt ? getCategoryMeta(receipt.category) : null;
  const CategoryIcon = meta?.Icon;

  const isProcessing = receipt?.phase === 'processing';
  const isDetails = receipt?.phase === 'details';
  const isConfirmedOrDetails =
    receipt?.phase === 'confirmed' || receipt?.phase === 'details';

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {receipt && (
          <motion.div
            key="tx-success-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            role="dialog"
            aria-modal="true"
            aria-label="Transaction confirmation"
            className="fixed inset-0 z-[70] bg-[#F8F9F7] dark:bg-[#0E1210] text-[#181C19] dark:text-[#EDF2EE] flex flex-col overflow-y-auto"
          >
            {/* Floating 2-second Saved Pop-up Toast (takes zero layout space) */}
            <AnimatePresence>
              {showSavedPopup && (
                <motion.div
                  key="saved-popup-toast"
                  role="status"
                  aria-live="polite"
                  initial={{ opacity: 0, y: -16, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -12, scale: 0.96 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="fixed top-[max(1rem,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-[80] px-4 py-2 rounded-full bg-[#144E2D] dark:bg-[#1E6B3F] text-white shadow-lg flex items-center gap-2 text-xs font-semibold whitespace-nowrap pointer-events-none"
                >
                  <Check className="w-3.5 h-3.5 text-[#6EE7B7] shrink-0" />
                  <span>
                    {isOnline
                      ? 'Saved to your Spendly account'
                      : 'Saved offline · Will sync when online'}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Main Centered Content */}
            <div className="flex-1 flex flex-col items-center justify-center px-5 pt-8 pb-5 w-full max-w-md mx-auto">
              {/* Top Confirmation Emblem + Amount (smoothly glides upward as details appear) */}
              <motion.div
                animate={{ y: isDetails ? -4 : 0 }}
                transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-col items-center text-center w-full"
              >
                <div className="relative flex items-center justify-center w-32 h-32">
                  {/* Processing Stage: Dual-Orbital Precision Rings + Subtle Spendly Core */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.84 }}
                    animate={
                      isProcessing
                        ? { opacity: 1, scale: 1 }
                        : { opacity: 0, scale: 0.72 }
                    }
                    transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-0 flex items-center justify-center pointer-events-none"
                  >
                    {/* Soft Breathing Emerald Aura (radial gradient avoids mobile blur-xl rasterization) */}
                    <motion.div
                      animate={{ scale: [0.92, 1.12, 0.92], opacity: [0.3, 0.55, 0.3] }}
                      transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut' }}
                      className="absolute w-28 h-28 rounded-full bg-[radial-gradient(circle,rgba(22,163,74,0.24)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(52,211,153,0.24)_0%,transparent_70%)]"
                    />

                    {/* Outer Counter-Rotating Hairline Precision Ring */}
                    <motion.svg
                      viewBox="0 0 100 100"
                      className="absolute w-[92px] h-[92px] text-[#144E2D]/30 dark:text-[#6EE7B7]/30"
                      animate={{ rotate: -360 }}
                      transition={{ repeat: Infinity, duration: 5.5, ease: 'linear' }}
                      fill="none"
                      aria-hidden="true"
                    >
                      <circle
                        cx="50"
                        cy="50"
                        r="46"
                        stroke="currentColor"
                        strokeWidth="1.25"
                        strokeDasharray="4 7"
                        strokeLinecap="round"
                      />
                    </motion.svg>

                    {/* Primary Orbital Sweep Ring + Glowing Leading Dot */}
                    <div className="relative w-20 h-20 flex items-center justify-center">
                      <div className="w-20 h-20 rounded-full border-[2.5px] border-[#DCECE0] dark:border-[#1E3326]" />
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{
                          repeat: Infinity,
                          duration: 1.05,
                          ease: 'linear',
                        }}
                        className="absolute inset-0 rounded-full border-[2.5px] border-transparent border-t-[#16A34A] border-r-[#16A34A]/40 dark:border-t-[#4ADE80] dark:border-r-[#4ADE80]/40"
                      >
                        <span className="absolute -top-[3px] left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-[#16A34A] dark:bg-[#6EE7B7] shadow-[0_0_8px_rgba(22,163,74,0.75)]" />
                      </motion.div>

                      {/* Minimal Center Spendly Leaf Pulse */}
                      <motion.div
                        animate={{ scale: [0.94, 1.04, 0.94], opacity: [0.75, 1, 0.75] }}
                        transition={{ repeat: Infinity, duration: 1.4, ease: 'easeInOut' }}
                        className="w-9 h-9 rounded-full bg-[#E7F1E9] dark:bg-[#16291E] flex items-center justify-center"
                      >
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <path
                            d="M19.5 4.5C12.5 4.5 6.5 8.5 5.5 16.5C5.5 16.5 9.5 19.5 15 17.5C19.5 15.8 20.5 10.2 19.5 4.5Z"
                            className="fill-[#144E2D] dark:fill-[#6EE7B7]"
                          />
                          <path
                            d="M5.5 19.5C8 15 11.5 11.5 16.5 8.5"
                            className="stroke-[#E7F1E9] dark:stroke-[#16291E]"
                            strokeWidth="2"
                            strokeLinecap="round"
                          />
                        </svg>
                      </motion.div>
                    </div>
                  </motion.div>

                  {/* Confirmed Stage: Luxury Fintech Medallion, Orbiting Halo, Sparkles & Specular Sheen */}
                  {isConfirmedOrDetails && (
                    <div className="relative flex items-center justify-center w-full h-full">
                      {/* Soft Layered Ambient Glow Halo */}
                      <motion.div
                        aria-hidden="true"
                        initial={{ scale: 0.4, opacity: 0 }}
                        animate={{
                          scale: isDetails ? [1, 1.08, 1] : 1.25,
                          opacity: isDetails ? [0.22, 0.34, 0.22] : 0.48,
                        }}
                        transition={
                          isDetails
                            ? { repeat: Infinity, duration: 3.6, ease: 'easeInOut' }
                            : { duration: 0.7, ease: [0.16, 1, 0.3, 1] }
                        }
                        className="absolute w-28 h-28 rounded-full bg-[radial-gradient(circle,rgba(22,163,74,0.28)_0%,rgba(212,175,55,0.12)_48%,transparent_72%)] dark:bg-[radial-gradient(circle,rgba(52,211,153,0.26)_0%,rgba(253,230,138,0.1)_48%,transparent_72%)] pointer-events-none"
                      />

                      {/* Silk Concentric Ripple Wave 1 (Soft Fill) */}
                      <motion.span
                        aria-hidden="true"
                        initial={{ scale: 0.72, opacity: 0.44 }}
                        animate={{ scale: 2.35, opacity: 0 }}
                        transition={{
                          duration: 0.96,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className="absolute w-20 h-20 rounded-full bg-[#16A34A]/30 dark:bg-[#4ADE80]/25 pointer-events-none"
                      />

                      {/* Silk Concentric Ripple Wave 2 (Crisp Emerald Hairline) */}
                      <motion.span
                        aria-hidden="true"
                        initial={{ scale: 0.78, opacity: 0.55 }}
                        animate={{ scale: 2.05, opacity: 0 }}
                        transition={{
                          duration: 0.88,
                          delay: 0.12,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className="absolute w-20 h-20 rounded-full border-[1.5px] border-[#16A34A]/55 dark:border-[#6EE7B7]/50 pointer-events-none"
                      />

                      {/* Silk Concentric Ripple Wave 3 (Delicate Champagne Echo) */}
                      <motion.span
                        aria-hidden="true"
                        initial={{ scale: 0.84, opacity: 0.45 }}
                        animate={{ scale: 2.45, opacity: 0 }}
                        transition={{
                          duration: 1.05,
                          delay: 0.24,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className="absolute w-20 h-20 rounded-full border border-[#D4AF37]/45 dark:border-[#FDE68A]/35 pointer-events-none"
                      />

                      {/* Continuously Orbiting Fine Horology-Style Precision Ring */}
                      <motion.div
                        aria-hidden="true"
                        initial={{ scale: 0.65, opacity: 0 }}
                        animate={{
                          scale: isDetails ? 0.9 : 1,
                          opacity: isDetails ? 0.75 : 0.9,
                        }}
                        transition={{ duration: 0.55, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
                        className="absolute inset-0 flex items-center justify-center pointer-events-none"
                      >
                        <motion.svg
                          viewBox="0 0 120 120"
                          className="w-[106px] h-[106px]"
                          animate={{ rotate: 360 }}
                          transition={{ repeat: Infinity, duration: 24, ease: 'linear' }}
                          fill="none"
                        >
                          <circle
                            cx="60"
                            cy="60"
                            r="53"
                            className="stroke-[#144E2D]/22 dark:stroke-[#6EE7B7]/25"
                            strokeWidth="1.2"
                            strokeDasharray="18 8 4 8"
                            strokeLinecap="round"
                          />
                          <circle
                            cx="60"
                            cy="7"
                            r="2.2"
                            className="fill-[#16A34A] dark:fill-[#6EE7B7]"
                          />
                          <circle
                            cx="60"
                            cy="113"
                            r="1.8"
                            className="fill-[#D4AF37] dark:fill-[#FDE68A]"
                          />
                        </motion.svg>
                      </motion.div>

                      {/* 12 Refined Sculpted Radial Celebration Rays */}
                      {BURST_ANGLES.map((angle, idx) => {
                        const isGoldAccent = idx % 3 === 1;
                        return (
                          <span
                            key={angle}
                            aria-hidden="true"
                            style={{ transform: `rotate(${angle}deg)` }}
                            className="absolute inset-0 flex items-start justify-center pointer-events-none"
                          >
                            <motion.span
                              initial={{ y: 12, opacity: 0, scaleY: 0.35 }}
                              animate={{
                                y: [12, -8, -14],
                                opacity: [0, 0.95, 0],
                                scaleY: [0.35, 1, 0.2],
                              }}
                              transition={{
                                duration: 0.78,
                                delay: 0.08 + (idx % 2) * 0.04,
                                ease: [0.22, 1, 0.36, 1],
                              }}
                              className={`rounded-full ${
                                isGoldAccent
                                  ? 'w-[2px] h-2 bg-[#D4AF37] dark:bg-[#FDE68A]'
                                  : 'w-[2.5px] h-3 bg-[#16A34A] dark:bg-[#4ADE80]'
                              }`}
                            />
                          </span>
                        );
                      })}

                      {/* 4 Classy Four-Point Diamond Star Sparkles */}
                      {SPARKLE_MOTES.map((mote, i) => (
                        <motion.span
                          key={i}
                          aria-hidden="true"
                          initial={{ x: mote.x * 0.55, y: mote.y * 0.55, scale: 0, opacity: 0, rotate: -30 }}
                          animate={{
                            x: isDetails ? mote.x * 0.9 : mote.x,
                            y: isDetails ? mote.y * 0.9 : mote.y,
                            scale: [0, 1.2, 0.85, 1.05, 0.82],
                            opacity: [0, 1, 0.55, 0.9, 0.5],
                            rotate: [0, 18, 0],
                          }}
                          transition={{
                            x: { duration: 0.65, delay: mote.delay, ease: [0.22, 1, 0.36, 1] },
                            y: { duration: 0.65, delay: mote.delay, ease: [0.22, 1, 0.36, 1] },
                            scale: {
                              duration: 3.4,
                              delay: mote.delay,
                              repeat: Infinity,
                              repeatType: 'mirror',
                              ease: 'easeInOut',
                            },
                            opacity: {
                              duration: 3.4,
                              delay: mote.delay,
                              repeat: Infinity,
                              repeatType: 'mirror',
                              ease: 'easeInOut',
                            },
                            rotate: {
                              duration: 4.2,
                              delay: mote.delay,
                              repeat: Infinity,
                              repeatType: 'mirror',
                              ease: 'easeInOut',
                            },
                          }}
                          className="absolute pointer-events-none"
                        >
                          <svg
                            width={mote.size}
                            height={mote.size}
                            viewBox="0 0 16 16"
                            fill="none"
                          >
                            <path
                              d="M8 0.5L9.7 6.3L15.5 8L9.7 9.7L8 15.5L6.3 9.7L0.5 8L6.3 6.3L8 0.5Z"
                              className={
                                mote.tone === 'gold'
                                  ? 'fill-[#D4AF37] dark:fill-[#FDE68A]'
                                  : 'fill-[#16A34A] dark:fill-[#6EE7B7]'
                              }
                            />
                          </svg>
                        </motion.span>
                      ))}

                      {/* Layered Emerald Medallion with Double Bezel & Diagonal Glass Sheen */}
                      <motion.div
                        initial={{ scale: 0.42, opacity: 0, rotate: -14 }}
                        animate={{
                          scale: isDetails ? 0.88 : 1,
                          opacity: 1,
                          rotate: 0,
                        }}
                        transition={{
                          scale: {
                            type: 'spring',
                            stiffness: 260,
                            damping: 20,
                          },
                          rotate: {
                            type: 'spring',
                            stiffness: 220,
                            damping: 22,
                          },
                          opacity: { duration: 0.24, ease: 'easeOut' },
                        }}
                        className="relative z-10 w-[82px] h-[82px] rounded-full bg-gradient-to-br from-[#22C55E] via-[#16A34A] to-[#114226] dark:from-[#34D399] dark:via-[#1E7E45] dark:to-[#0F3D23] ring-4 ring-white/90 dark:ring-[#151E18] border border-white/30 shadow-[0_14px_34px_rgba(20,78,45,0.34)] dark:shadow-[0_14px_34px_rgba(16,185,129,0.24)] flex items-center justify-center overflow-hidden"
                      >
                        {/* Subtle Top Gloss Rim */}
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-2 top-1 h-6 rounded-full bg-gradient-to-b from-white/25 to-transparent pointer-events-none"
                        />

                        {/* Diagonal Specular Light-Sheen Sweep */}
                        <motion.span
                          aria-hidden="true"
                          initial={{ x: '-140%' }}
                          animate={{ x: '170%' }}
                          transition={{
                            duration: 0.9,
                            delay: 0.52,
                            repeat: Infinity,
                            repeatDelay: 4.2,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="absolute inset-y-0 w-9 -skew-x-20 bg-gradient-to-r from-transparent via-white/40 to-transparent pointer-events-none"
                        />

                        {/* Inner Precision Circle Stroke + Animated Checkmark */}
                        <svg
                          viewBox="0 0 64 64"
                          className="relative z-10 w-12 h-12 text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.16)]"
                          fill="none"
                          aria-hidden="true"
                        >
                          <motion.circle
                            cx="32"
                            cy="32"
                            r="26"
                            stroke="rgba(255,255,255,0.32)"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                            initial={{ pathLength: 0, opacity: 0, rotate: -90 }}
                            animate={{ pathLength: 1, opacity: 1, rotate: -90 }}
                            style={{ originX: '32px', originY: '32px' }}
                            transition={{
                              pathLength: { duration: 0.58, delay: 0.08, ease: [0.22, 1, 0.36, 1] },
                              opacity: { duration: 0.16, delay: 0.06 },
                            }}
                          />
                          <motion.path
                            d="M20 33.2 L28.4 41.6 L44.6 24.4"
                            stroke="currentColor"
                            strokeWidth="4.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            initial={{ pathLength: 0, opacity: 0 }}
                            animate={{ pathLength: 1, opacity: 1 }}
                            transition={{
                              pathLength: {
                                duration: 0.5,
                                delay: 0.2,
                                ease: [0.22, 1, 0.36, 1],
                              },
                              opacity: { duration: 0.12, delay: 0.18 },
                            }}
                          />
                        </svg>
                      </motion.div>
                    </div>
                  )}
                </div>

                {/* Status Text & Hero Amount */}
                <div className="min-h-[76px] flex flex-col items-center justify-start mt-1">
                  <AnimatePresence mode="wait">
                    {isProcessing ? (
                      <motion.div
                        key="processing-label"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.22, ease: 'easeOut' }}
                        className="pt-2 space-y-1"
                      >
                        <p className="text-[15px] font-semibold text-[#181C19] dark:text-[#EDF2EE]">
                          {receipt.type === 'income'
                            ? 'Recording income...'
                            : 'Recording expense...'}
                        </p>
                        <p className="text-xs text-[#647067] dark:text-[#96A399]">
                          {isOnline
                            ? 'Syncing securely with your account'
                            : 'Saving securely on this device'}
                        </p>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="confirmed-amount"
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.42,
                          delay: 0.14,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="space-y-1"
                      >
                        <p
                          className={`font-display font-bold tracking-tight tabular-nums leading-none text-[36px] sm:text-[40px] ${
                            receipt.type === 'income'
                              ? 'text-[#15803D] dark:text-[#4ADE80]'
                              : 'text-[#181C19] dark:text-[#EDF2EE]'
                          }`}
                        >
                          {formatSignedCurrency(receipt.amount, receipt.type, currency)}
                        </p>
                        <p className="text-[14px] font-semibold text-[#144E2D] dark:text-[#6EE7B7] pt-1">
                          {receipt.type === 'income' ? 'Income Added' : 'Expense Added'}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>

              {/* Transaction Details Card + Dynamic Finance Tagline */}
              <AnimatePresence>
                {isDetails && (
                  <motion.div
                    key="receipt-details-section"
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 12 }}
                    transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
                    className="w-full mt-5 space-y-3.5"
                  >
                    {/* Receipt Details Card */}
                    <div className="w-full bg-white dark:bg-[#141A16] rounded-2xl border border-[#EAECE8] dark:border-[#232B25] shadow-2xs overflow-hidden">
                      {/* Title & Category Header */}
                      <div className="p-4 flex items-center gap-3.5 border-b border-[#ECEEEB] dark:border-[#212923]">
                        {meta && CategoryIcon && (
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${meta.bgClass}`}
                          >
                            <CategoryIcon className={`w-5 h-5 ${meta.iconColorClass}`} />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="font-display text-[15px] font-bold text-[#181C19] dark:text-[#EDF2EE] truncate">
                            {receipt.title}
                          </p>
                          <p className="text-xs text-[#647067] dark:text-[#96A399] truncate">
                            {receipt.category}
                          </p>
                        </div>
                      </div>

                      {/* Key-Value Details */}
                      <div className="px-4 py-3 space-y-2.5 text-[13px]">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-[#647067] dark:text-[#96A399]">Type</span>
                          <span
                            className={`font-semibold ${
                              receipt.type === 'income'
                                ? 'text-[#15803D] dark:text-[#4ADE80]'
                                : 'text-[#DC2626] dark:text-[#F87171]'
                            }`}
                          >
                            {receipt.type === 'income' ? 'Income' : 'Expense'}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <span className="text-[#647067] dark:text-[#96A399]">
                            Payment Method
                          </span>
                          <span className="font-medium text-[#181C19] dark:text-[#EDF2EE]">
                            {receipt.paymentMethod}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <span className="text-[#647067] dark:text-[#96A399]">Date</span>
                          <span className="font-medium text-[#181C19] dark:text-[#EDF2EE] tabular-nums">
                            {formatShortDate(receipt.date)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <span className="text-[#647067] dark:text-[#96A399]">Time</span>
                          <span className="font-medium text-[#181C19] dark:text-[#EDF2EE] tabular-nums">
                            {formatRecordedTime(receipt.recordedAt)}
                          </span>
                        </div>

                        {receipt.notes && (
                          <div className="pt-2 border-t border-[#F0F2EF] dark:border-[#1F2722]">
                            <p className="text-[11.5px] text-[#647067] dark:text-[#96A399] mb-0.5">
                              Notes
                            </p>
                            <p className="text-[13px] text-[#181C19] dark:text-[#EDF2EE] leading-relaxed break-words">
                              {receipt.notes}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Rotating Finance / Motivation Tagline */}
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.4,
                        delay: 0.14,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="rounded-2xl bg-[#EAF4EC]/85 dark:bg-[#14241A] border border-[#D4E7D7] dark:border-[#21392B] px-4 py-3 flex items-start gap-3"
                    >
                      <div className="w-7 h-7 rounded-lg bg-white/85 dark:bg-[#1D3527] flex items-center justify-center shrink-0 mt-0.5">
                        {receipt.type === 'income' ? (
                          <TrendingUp className="w-3.5 h-3.5 text-[#144E2D] dark:text-[#6EE7B7]" />
                        ) : (
                          <Lightbulb className="w-3.5 h-3.5 text-[#144E2D] dark:text-[#6EE7B7]" />
                        )}
                      </div>
                      <p className="text-xs sm:text-[13px] text-[#284231] dark:text-[#C5DFCD] leading-relaxed font-medium">
                        {receipt.tagline}
                      </p>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Bottom Done Button */}
            <div className="w-full max-w-md mx-auto px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-2">
              <AnimatePresence>
                {isDetails && (
                  <motion.button
                    key="tx-done-button"
                    type="button"
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    transition={{
                      duration: 0.38,
                      delay: 0.18,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    onClick={onDone}
                    className="w-full h-12 rounded-2xl bg-[#144E2D] hover:bg-[#0E3A21] dark:bg-[#1E6B3F] dark:hover:bg-[#185733] text-white font-display font-semibold text-[15px] shadow-xs active:scale-[0.99] transition-all cursor-pointer"
                  >
                    Done
                  </motion.button>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
});

TransactionSuccessOverlay.displayName = 'TransactionSuccessOverlay';
