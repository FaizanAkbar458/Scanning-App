import React from 'react';
import { Home, ScanLine, QrCode, History, Settings } from 'lucide-react';
import type { AppRoute } from '../types/qr';

interface BottomNavProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

const NAV_ITEMS: { id: AppRoute; label: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'scanner', label: 'Scan', icon: ScanLine },
  { id: 'generator', label: 'Create', icon: QrCode },
  { id: 'history', label: 'History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const BottomNav: React.FC<BottomNavProps> = ({ currentRoute, onNavigate }) => {
  const activeId: AppRoute =
    currentRoute === 'upload' || currentRoute === 'batch'
      ? 'scanner'
      : currentRoute === 'about' || currentRoute === 'premium'
        ? 'settings'
        : currentRoute;

  return (
    <nav
      aria-label="Primary navigation"
      className="shrink-0 grid grid-cols-5 items-center bg-white/95 dark:bg-[#0D1629]/95 backdrop-blur-md border-t border-slate-200/80 dark:border-slate-800/80 px-1 pt-1.5 pb-1.5 pb-safe z-30"
    >
      {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
        const active = activeId === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onNavigate(id)}
            aria-current={active ? 'page' : undefined}
            className={`min-h-[48px] flex flex-col items-center justify-center rounded-xl transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1769FF] ${
              active
                ? 'text-[#1769FF] dark:text-[#3985FF]'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Icon className="w-[21px] h-[21px]" strokeWidth={active ? 2.4 : 1.9} />
            <span className={`text-[11px] mt-0.5 leading-tight whitespace-nowrap ${active ? 'font-semibold' : 'font-medium'}`}>
              {label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
