import React from 'react';
import { ScreenView } from '../types';

interface TopAppBarProps {
  screen: ScreenView;
  hasActiveShift: boolean;
  isSignedIn: boolean;
  onNavigate: (screen: ScreenView) => void;
  onBack: () => void;
  onOpenSettings: () => void;
}

const SCREEN_TITLES: Record<ScreenView, string> = {
  dashboard: 'OTKru',
  'new-shift': 'Tetapan Event Baru',
  'active-shift': 'Syif Sedang Berjalan',
  'manual-calc': 'Kira Manual',
  'claim-slip': 'OTKru',
};

export const TopAppBar: React.FC<TopAppBarProps> = ({
  screen,
  hasActiveShift,
  isSignedIn,
  onNavigate,
  onBack,
  onOpenSettings,
}) => {
  const isDashboard = screen === 'dashboard';
  const showSettings = screen !== 'new-shift' && screen !== 'claim-slip';

  const navItems: { id: ScreenView; label: string }[] = [
    { id: 'dashboard', label: 'Utama' },
    { id: 'active-shift', label: hasActiveShift ? 'Syif Aktif' : 'Syif' },
    { id: 'manual-calc', label: 'Kiraan' },
    { id: 'claim-slip', label: 'Slip' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-surface-container-lowest/95 backdrop-blur-md border-b border-outline-variant/40">
      <div className="flex items-center justify-between gap-4 w-full px-4 h-16 max-w-5xl mx-auto">
        {/* Left Zone: Wordmark or Back Button */}
        <div className="flex items-center gap-3 min-w-0 shrink-0">
          {!isDashboard ? (
            <button
              type="button"
              onClick={onBack}
              aria-label="Kembali"
              className="w-11 h-11 -ml-2 flex items-center justify-center rounded-full text-on-surface hover:bg-surface-container-high active:scale-95 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="material-symbols-outlined">arrow_back</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg px-1 py-0.5"
          >
            <span className="text-[20px] leading-7 font-bold tracking-tight text-on-surface whitespace-nowrap">
              {isDashboard ? 'OTKru' : SCREEN_TITLES[screen]}
            </span>
          </button>
        </div>

        {/* Center Zone: Desktop Navigation Links */}
        <nav
          aria-label="Navigasi Desktop"
          className="hidden md:flex items-center gap-6"
        >
          {navItems.map((item) => {
            const isActive =
              screen === item.id ||
              (item.id === 'active-shift' && screen === 'new-shift');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-t ${
                  isActive
                    ? 'text-primary border-primary'
                    : 'text-on-surface-variant border-transparent hover:text-on-surface'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right Zone: Settings Action */}
        <div className="flex items-center gap-2 shrink-0">
          {showSettings ? (
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Tetapan"
              title={isSignedIn ? 'Tetapan & Akaun Disambung' : 'Tetapan'}
              className="w-11 h-11 flex items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface active:scale-95 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="material-symbols-outlined">settings</span>
            </button>
          ) : (
            <div className="w-11 h-11" aria-hidden="true" />
          )}
        </div>
      </div>
    </header>
  );
};

interface BottomNavBarProps {
  screen: ScreenView;
  onNavigate: (screen: ScreenView) => void;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  screen,
  onNavigate,
}) => {
  const tabs: { id: ScreenView; label: string; icon: string }[] = [
    { id: 'dashboard', label: 'Utama', icon: 'home' },
    { id: 'active-shift', label: 'Syif', icon: 'timer' },
    { id: 'manual-calc', label: 'Kiraan', icon: 'calculate' },
    { id: 'claim-slip', label: 'Slip', icon: 'receipt_long' },
  ];

  return (
    <nav
      aria-label="Navigasi Utama"
      className="fixed bottom-0 left-0 w-full z-50 bg-surface-container-low/95 backdrop-blur-md border-t border-outline-variant/60 md:hidden"
    >
      <div className="flex justify-around items-center px-2 py-2 max-w-md mx-auto">
        {tabs.map((tab) => {
          const isActive = screen === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center rounded-xl px-3 py-1.5 min-w-[64px] min-h-[44px] active:scale-95 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                isActive
                  ? 'bg-primary-container text-on-primary-container'
                  : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
              }`}
            >
              <span
                className={`material-symbols-outlined ${
                  isActive ? 'material-symbols-filled' : ''
                }`}
              >
                {tab.icon}
              </span>
              <span className="text-[11px] leading-[14px] font-medium tracking-[0.02em] mt-0.5 whitespace-nowrap">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
