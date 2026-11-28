import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  BellOff,
  Clock,
  Cloud,
  RotateCcw,
  Target,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { AppNotification } from '../../utils/notifications';

interface NotificationsViewProps {
  notifications: AppNotification[];
  dismissedCount: number;
  onDismiss: (id: string) => void;
  onClearAll: () => void;
  onRestore: () => void;
  onBack: () => void;
}

type FilterTab = 'all' | 'alerts' | 'updates';

const SWIPE_DELETE_THRESHOLD = -76;
const SWIPE_MAX_LEFT = -200;

const CATEGORY_LABELS: Record<AppNotification['category'], string> = {
  budget: 'Budget',
  reminder: 'Daily Reminder',
  goal: 'Savings Goal',
  summary: 'Monthly Summary',
  sync: 'Cloud Sync',
};

function getCategoryIcon(notification: AppNotification) {
  if (notification.category === 'budget') {
    return notification.tone === 'warn' ? AlertTriangle : Wallet;
  }
  if (notification.category === 'reminder') return Clock;
  if (notification.category === 'goal') return Target;
  if (notification.category === 'summary') return BarChart3;
  return Cloud;
}

interface SwipeableNotificationRowProps {
  notification: AppNotification;
  onDismiss: (id: string) => void;
}

const SwipeableNotificationRow: React.FC<SwipeableNotificationRowProps> = ({
  notification,
  onDismiss,
}) => {
  const [offsetX, setOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isDismissing, setIsDismissing] = useState(false);

  const dragRef = useRef<{
    pointerId: number | null;
    startX: number;
    startY: number;
    startTime: number;
    lockedAxis: 'x' | 'y' | null;
  }>({
    pointerId: null,
    startX: 0,
    startY: 0,
    startTime: 0,
    lockedAxis: null,
  });

  const triggerDismiss = () => {
    if (isDismissing) return;
    setIsDismissing(true);
    setIsDragging(false);
    setOffsetX(-420);
    window.setTimeout(() => {
      onDismiss(notification.id);
    }, 180);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDismissing) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button')) return;

    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: Date.now(),
      lockedAxis: null,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragRef.current;
    if (state.pointerId !== e.pointerId || isDismissing) return;

    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;

    if (state.lockedAxis === null) {
      if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) {
        state.lockedAxis = 'y';
        return;
      }
      if (Math.abs(dx) > 6 && Math.abs(dx) >= Math.abs(dy)) {
        state.lockedAxis = 'x';
        setIsDragging(true);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore pointer capture errors
        }
      } else {
        return;
      }
    }

    if (state.lockedAxis === 'x') {
      const clamped = Math.min(0, Math.max(SWIPE_MAX_LEFT, dx));
      setOffsetX(clamped);
    }
  };

  const finishGesture = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragRef.current;
    if (state.pointerId !== e.pointerId) return;

    const wasHorizontal = state.lockedAxis === 'x';
    const elapsed = Math.max(1, Date.now() - state.startTime);
    const dx = e.clientX - state.startX;
    const velocity = Math.abs(dx) / elapsed;

    state.pointerId = null;
    state.lockedAxis = null;
    setIsDragging(false);

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore release errors
      }
    }

    if (!wasHorizontal) return;

    if (offsetX <= SWIPE_DELETE_THRESHOLD || (dx <= -38 && velocity > 0.45)) {
      triggerDismiss();
    } else {
      setOffsetX(0);
    }
  };

  const revealProgress = Math.min(1, Math.abs(offsetX) / 76);
  const Icon = getCategoryIcon(notification);

  const iconContainerClass =
    notification.tone === 'warn'
      ? 'bg-[#FDF2F2] dark:bg-[#2F1A1D] text-[#DC2626] dark:text-[#F87171]'
      : notification.tone === 'good'
      ? 'bg-[#EAF4EC] dark:bg-[#173021] text-[#144E2D] dark:text-[#6EE7B7]'
      : 'bg-[#F0F2EF] dark:bg-[#1F2722] text-[#4C5C50] dark:text-[#96A399]';

  const titleClass =
    notification.tone === 'warn'
      ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
      : 'text-[#181C19] dark:text-[#EDF2EE]';

  return (
    <div
      className={`relative overflow-hidden rounded-2xl transition-all duration-180 ${
        isDismissing ? 'opacity-0 max-h-0 my-0' : 'opacity-100 max-h-48'
      }`}
    >
      {/* Red Swipe-Left Delete Reveal Layer */}
      <div
        aria-hidden="true"
        className="absolute inset-0 rounded-2xl bg-[#DC2626] dark:bg-[#B91C1C] flex items-center justify-end pr-5 select-none"
      >
        <div
          className="inline-flex items-center gap-1.5 text-white text-xs sm:text-[13px] font-semibold transition-transform"
          style={{
            opacity: Math.max(0.25, revealProgress),
            transform: `scale(${0.86 + revealProgress * 0.14})`,
          }}
        >
          <Trash2 className="w-4 h-4" />
          <span>Delete</span>
        </div>
      </div>

      {/* Foreground Swipeable Card */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishGesture}
        onPointerCancel={finishGesture}
        style={{
          transform: `translate3d(${offsetX}px, 0, 0)`,
          transition: isDragging
            ? 'none'
            : 'transform 200ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className="relative z-10 p-4 rounded-2xl bg-white dark:bg-[#141A16] border border-[#EAECE8] dark:border-[#232B25] touch-pan-y select-none cursor-grab active:cursor-grabbing"
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${iconContainerClass}`}
          >
            <Icon className="w-[18px] h-[18px]" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#6B756D] dark:text-[#8E9B92]">
              <span>{CATEGORY_LABELS[notification.category]}</span>
              {notification.tone === 'warn' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#DC2626] dark:text-[#F87171]">
                    Action needed
                  </span>
                </>
              )}
            </div>

            <p className={`text-[14px] sm:text-[14.5px] font-semibold mt-0.5 leading-snug ${titleClass}`}>
              {notification.title}
            </p>
            <p className="text-xs sm:text-[13px] text-[#555F57] dark:text-[#A3B0A7] mt-1 leading-relaxed">
              {notification.detail}
            </p>
          </div>

          <button
            type="button"
            onClick={triggerDismiss}
            aria-label={`Delete notification: ${notification.title}`}
            title="Delete"
            className="w-7 h-7 -mr-1 -mt-1 rounded-lg flex items-center justify-center text-[#7D877F] hover:text-[#DC2626] dark:text-[#8E9B92] dark:hover:text-[#F87171] hover:bg-[#F4F6F3] dark:hover:bg-[#1F2722] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  notifications,
  dismissedCount,
  onDismiss,
  onClearAll,
  onRestore,
  onBack,
}) => {
  const [filter, setFilter] = useState<FilterTab>('all');

  const alertCount = useMemo(
    () => notifications.filter((n) => n.tone === 'warn').length,
    [notifications]
  );

  const updateCount = notifications.length - alertCount;

  const filteredNotifications = useMemo(() => {
    if (filter === 'alerts') return notifications.filter((n) => n.tone === 'warn');
    if (filter === 'updates') return notifications.filter((n) => n.tone !== 'warn');
    return notifications;
  }, [notifications, filter]);

  const filterOptions: { id: FilterTab; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: notifications.length },
    { id: 'alerts', label: 'Alerts', count: alertCount },
    { id: 'updates', label: 'Updates', count: updateCount },
  ];

  return (
    <div className="space-y-4 sm:space-y-5 max-w-2xl">
      {/* Page Header */}
      <div className="flex items-start gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onBack}
          aria-label="Go back"
          className="w-9 h-9 rounded-xl border border-[#E2E6E0] dark:border-[#242D27] bg-white dark:bg-[#141A16] hover:bg-[#F4F6F3] dark:hover:bg-[#1B231E] flex items-center justify-center text-[#353C37] dark:text-[#C5D1C8] transition-colors cursor-pointer shrink-0 mt-0.5"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="min-w-0">
          <h1 className="font-display text-[22px] sm:text-[26px] font-bold tracking-tight text-[#181C19] dark:text-[#EDF2EE] leading-tight">
            Notifications
          </h1>
          <p className="text-xs sm:text-sm text-[#647067] dark:text-[#96A399] mt-0.5 leading-snug">
            Swipe left on any alert to delete.
          </p>
        </div>
      </div>

      {/* Filter Bar + List Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div
          role="tablist"
          aria-label="Filter notifications"
          className="inline-flex items-center p-1 rounded-xl bg-[#EEF1ED] dark:bg-[#161D18] border border-[#E5E8E3] dark:border-[#222B24]"
        >
          {filterOptions.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.id)}
                className={`h-7 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-white dark:bg-[#222C25] text-[#181C19] dark:text-[#EDF2EE] shadow-2xs'
                    : 'text-[#5C665E] dark:text-[#8E9B92] hover:text-[#181C19] dark:hover:text-[#EDF2EE]'
                }`}
              >
                <span>{tab.label}</span>
                <span className="text-[11px] tabular-nums opacity-75">{tab.count}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5 ml-auto">
          {dismissedCount > 0 && (
            <button
              type="button"
              onClick={onRestore}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#144E2D] dark:text-[#6EE7B7] hover:underline cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="tabular-nums">Restore ({dismissedCount})</span>
            </button>
          )}
          {notifications.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg border border-[#F3D9DB] dark:border-[#3D2024] bg-[#FDF5F5] dark:bg-[#231517] hover:bg-[#FBEAEA] dark:hover:bg-[#2C1A1C] text-xs font-semibold text-[#DC2626] dark:text-[#F87171] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3 h-3" />
              <span>Clear all</span>
            </button>
          )}
        </div>
      </div>

      {/* Notification List / Empty States */}
      {notifications.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#141A16] border border-[#EAECE8] dark:border-[#232B25] py-12 px-6 text-center">
          <div className="w-11 h-11 rounded-2xl bg-[#EEF5EF] dark:bg-[#1A2A20] flex items-center justify-center mx-auto mb-3">
            <BellOff className="w-5 h-5 text-[#144E2D] dark:text-[#6EE7B7]" />
          </div>
          <p className="font-display text-[15px] font-bold text-[#181C19] dark:text-[#EDF2EE]">
            All caught up
          </p>
          <p className="text-xs sm:text-[13px] text-[#647067] dark:text-[#96A399] mt-1 max-w-xs mx-auto leading-relaxed">
            You have no active alerts right now.
          </p>
          {dismissedCount > 0 && (
            <button
              type="button"
              onClick={onRestore}
              className="mt-4 h-8 px-3.5 rounded-lg bg-[#EAF4EC] hover:bg-[#DCECE0] dark:bg-[#173021] dark:hover:bg-[#1E3D2A] text-xs font-semibold text-[#144E2D] dark:text-[#6EE7B7] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="tabular-nums">Restore dismissed ({dismissedCount})</span>
            </button>
          )}
        </div>
      ) : filteredNotifications.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#141A16] border border-[#EAECE8] dark:border-[#232B25] py-10 px-6 text-center">
          <p className="font-display text-sm font-semibold text-[#181C19] dark:text-[#EDF2EE]">
            {filter === 'alerts' ? 'No urgent alerts' : 'No general updates'}
          </p>
          <p className="text-xs text-[#647067] dark:text-[#96A399] mt-1">
            {filter === 'alerts'
              ? 'Your budget, reminders, and goal deadlines look good.'
              : 'Switch to All to view your active notifications.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredNotifications.map((notification) => (
            <SwipeableNotificationRow
              key={notification.id}
              notification={notification}
              onDismiss={onDismiss}
            />
          ))}
        </div>
      )}
    </div>
  );
};
