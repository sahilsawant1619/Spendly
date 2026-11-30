import React, { useEffect, useRef, useState } from 'react';
import { Bell, Eye, EyeOff, LogOut, Moon, Search, Settings, Sun, X } from 'lucide-react';
import { NavTab, ThemeMode } from '../../types/finance';
import { PWAInstallButton } from './PWAInstallButton';
import { SpendlyLogo } from './Sidebar';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: () => void;
  userName: string;
  userEmail?: string | null;
  userPhotoUrl?: string | null;
  theme: ThemeMode;
  onToggleTheme: () => void;
  discreetMode: boolean;
  onToggleDiscreetMode: () => void;
  onNavigate: (tab: NavTab) => void;
  onSignOut: () => void;
  notificationCount: number;
  hasWarningNotification: boolean;
  isNotificationsActive: boolean;
  onToggleNotifications: () => void;
  showSearch?: boolean;
}

export const Header: React.FC<HeaderProps> = React.memo(({
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  userName,
  userEmail,
  userPhotoUrl,
  theme,
  onToggleTheme,
  discreetMode,
  onToggleDiscreetMode,
  onNavigate,
  onSignOut,
  notificationCount,
  hasWarningNotification,
  isNotificationsActive,
  onToggleNotifications,
  showSearch = true,
}) => {
  const [profileOpen, setProfileOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAvatarError(false);
  }, [userPhotoUrl]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const initial = (userName.trim()[0] || 'S').toUpperCase();
  const showPhoto = Boolean(userPhotoUrl && !avatarError);

  return (
    <header className="sticky top-0 z-20 bg-[#F8F9F7] dark:bg-[#0E1210] lg:bg-[#F8F9F7]/95 lg:dark:bg-[#0E1210]/95 lg:backdrop-blur-md border-b border-[#EAECE8]/80 dark:border-[#1E2520] px-3.5 sm:px-6 lg:px-8 py-1.5 sm:py-3 lg:py-3.5 no-print">
      <div className="flex items-center justify-between gap-2 sm:gap-3 max-w-[1360px] mx-auto min-h-[40px]">
        {/* Mobile Brand Mark */}
        <div className="lg:hidden shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="focus:outline-none py-1 pr-2 cursor-pointer"
          >
            <SpendlyLogo />
          </button>
        </div>

        {/* Desktop Search Field */}
        {showSearch ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSearchSubmit();
            }}
            className="hidden sm:flex items-center flex-1 max-w-[440px] relative"
          >
            <Search className="w-4 h-4 text-[#6B756D] dark:text-[#8E9B92] absolute left-4 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search transactions..."
              aria-label="Search transactions"
              className="w-full h-10 pl-10 pr-9 rounded-full bg-white dark:bg-[#151B17] border border-[#E5E8E3] dark:border-[#242D27] text-[13.5px] text-[#181C19] dark:text-[#EDF2EE] placeholder:text-[#7D877F] dark:placeholder:text-[#6E7A71] focus:outline-none focus:border-[#144E2D] dark:focus:border-[#4ADE80] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-3 p-1 rounded-full text-[#7D877F] hover:text-[#181C19] dark:hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </form>
        ) : (
          <div className="hidden sm:block flex-1" aria-hidden="true" />
        )}

        {/* Right Controls */}
        <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
          {/* PWA Install Button (hidden when already installed) */}
          <PWAInstallButton />

          {/* Discreet Mode (Mask Balances) Toggle */}
          <button
            type="button"
            onClick={onToggleDiscreetMode}
            aria-pressed={discreetMode}
            aria-label={discreetMode ? 'Show financial amounts' : 'Hide financial amounts'}
            title={discreetMode ? 'Discreet mode on — click to show amounts' : 'Discreet mode — hide amounts'}
            className={`w-10 h-10 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              discreetMode
                ? 'bg-[#E7F1E9] dark:bg-[#1A3323] text-[#144E2D] dark:text-[#6EE7B7]'
                : 'text-[#353C37] dark:text-[#C5D1C8] hover:bg-[#EAECE8] dark:hover:bg-[#1C241F]'
            }`}
          >
            {discreetMode ? (
              <EyeOff className="w-[18px] h-[18px]" />
            ) : (
              <Eye className="w-[18px] h-[18px]" />
            )}
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            className="w-10 h-10 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-[#353C37] dark:text-[#C5D1C8] hover:bg-[#EAECE8] dark:hover:bg-[#1C241F] transition-colors cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="w-[18px] h-[18px]" />
            ) : (
              <Moon className="w-[18px] h-[18px]" />
            )}
          </button>

          {/* Dedicated Notifications Page Toggle */}
          <button
            type="button"
            onClick={() => {
              setProfileOpen(false);
              onToggleNotifications();
            }}
            aria-label={
              notificationCount > 0
                ? `Notifications (${notificationCount} unread)`
                : 'Notifications'
            }
            aria-current={isNotificationsActive ? 'page' : undefined}
            title="Notifications"
            className={`w-10 h-10 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer relative ${
              isNotificationsActive
                ? 'bg-[#E7F1E9] dark:bg-[#1A3323] text-[#144E2D] dark:text-[#6EE7B7]'
                : 'text-[#353C37] dark:text-[#C5D1C8] hover:bg-[#EAECE8] dark:hover:bg-[#1C241F]'
            }`}
          >
            <Bell className="w-[18px] h-[18px]" />
            {notificationCount > 0 && (
              <span
                aria-hidden="true"
                className={`absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full text-[10px] font-bold leading-4 text-center text-white tabular-nums ${
                  hasWarningNotification ? 'bg-[#DC2626]' : 'bg-[#144E2D] dark:bg-[#1E6B3F]'
                }`}
              >
                {notificationCount > 9 ? '9+' : notificationCount}
              </span>
            )}
          </button>

          {/* Profile Avatar & Account Menu */}
          <div className="relative ml-1 sm:ml-0" ref={profileRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((prev) => !prev)}
              aria-label="Open account menu"
              title={`${userName} — Account`}
              className={`w-9 h-9 rounded-full overflow-hidden flex items-center justify-center transition-colors cursor-pointer shrink-0 ring-1 ring-black/5 dark:ring-white/10 ${
                showPhoto
                  ? 'bg-[#E7F1E9] dark:bg-[#1A3323]'
                  : 'bg-[#144E2D] hover:bg-[#0E3A21] dark:bg-[#1E6B3F] text-white font-display font-semibold text-sm'
              }`}
            >
              {showPhoto ? (
                <img
                  src={userPhotoUrl || ''}
                  alt={userName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                initial
              )}
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-[#161D18] rounded-2xl border border-[#E5E8E3] dark:border-[#263029] shadow-lg p-3 z-50">
                <div className="flex items-center gap-2.5 px-2 py-2 border-b border-[#F0F2EF] dark:border-[#222A24] mb-1.5">
                  <div
                    className={`w-9 h-9 rounded-full overflow-hidden flex items-center justify-center shrink-0 ${
                      showPhoto
                        ? 'bg-[#E7F1E9] dark:bg-[#1A3323]'
                        : 'bg-[#144E2D] dark:bg-[#1E6B3F] text-white font-display font-semibold text-sm'
                    }`}
                  >
                    {showPhoto ? (
                      <img
                        src={userPhotoUrl || ''}
                        alt={userName}
                        referrerPolicy="no-referrer"
                        onError={() => setAvatarError(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      initial
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#181C19] dark:text-[#EDF2EE] truncate">
                      {userName}
                    </p>
                    {userEmail && (
                      <p className="text-xs text-[#6B756D] dark:text-[#8E9B92] truncate">
                        {userEmail}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onNavigate('settings');
                  }}
                  className="w-full px-2.5 py-2.5 sm:py-2 rounded-xl text-left text-xs font-medium text-[#181C19] dark:text-[#EDF2EE] hover:bg-[#F4F6F3] dark:hover:bg-[#1F2722] flex items-center gap-2 cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>Account Settings</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onSignOut();
                  }}
                  className="w-full px-2.5 py-2.5 sm:py-2 rounded-xl text-left text-xs font-medium text-[#DC2626] dark:text-[#F87171] hover:bg-[#FDF2F2] dark:hover:bg-[#2F1A1D] flex items-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
});

Header.displayName = 'Header';
