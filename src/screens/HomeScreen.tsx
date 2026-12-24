import React from 'react';
import {
  Upload,
  Camera,
  Settings,
  Crown,
  History,
  Info,
  QrCode,
  Layers,
  ChevronRight,
  BarChart3,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { ContentTypeIcon } from '../components/ContentTypeIcon';
import type { AppRoute, ScanRecord } from '../types/qr';
import { formatRelativeTime, getSevenDayActivity } from '../utils/storage';

interface HomeScreenProps {
  history: ScanRecord[];
  onNavigate: (route: AppRoute) => void;
  onOpenRecord: (record: ScanRecord) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  history,
  onNavigate,
  onOpenRecord,
}) => {
  const recentScans = history.slice(0, 3);
  const activity = getSevenDayActivity(history);
  const maxDay = Math.max(1, ...activity.map((d) => d.count));

  const todayCount = activity[activity.length - 1]?.count ?? 0;

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-[#F5F8FF] dark:bg-[#080E1D]">
      {/* Header */}
      <header className="shrink-0 flex items-center justify-between px-5 pt-4 pb-3 bg-[#F5F8FF] dark:bg-[#080E1D]">
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandLogo size={36} className="shrink-0 shadow-sm rounded-[10px]" />
          <div className="min-w-0">
            <h1 className="text-[18px] font-extrabold tracking-tight text-[#0B1528] dark:text-white leading-none truncate">
              QR Scanner <span className="text-[#1769FF] dark:text-[#3985FF]">Pro</span>
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('premium')}
            aria-label="View Premium features"
            className="w-10 h-10 rounded-xl bg-amber-400/15 dark:bg-amber-400/15 text-amber-600 dark:text-amber-400 flex items-center justify-center hover:bg-amber-400/25 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            <Crown className="w-[18px] h-[18px]" strokeWidth={2.2} />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            aria-label="Open Settings"
            className="w-10 h-10 rounded-xl bg-white dark:bg-[#111B30] text-[#0B1528] dark:text-slate-200 border border-slate-200/80 dark:border-slate-800 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-[#17233D] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1769FF]"
          >
            <Settings className="w-[18px] h-[18px]" strokeWidth={2.1} />
          </button>
        </div>
      </header>

      {/* Scrollable Dashboard Content */}
      <main className="flex-1 min-h-0 overflow-y-auto app-scroll px-5 pb-6 space-y-4 animate-screen-enter">
        {/* Welcome Block */}
        <section className="pt-1">
          <h2 className="text-[22px] font-bold tracking-tight text-[#0B1528] dark:text-white leading-tight [text-wrap:balance]">
            Ready to scan or create
          </h2>
          <p className="mt-1 text-[13.5px] leading-snug text-slate-600 dark:text-slate-400">
            Decode QR codes privately on your device, inspect links safely, or build custom QR graphics.
          </p>
        </section>

        {/* Primary Action Cards */}
        <section className="grid grid-cols-2 gap-3" aria-label="Primary scanning actions">
          <button
            type="button"
            onClick={() => onNavigate('upload')}
            className="group relative overflow-hidden rounded-[22px] p-4 min-h-[126px] flex flex-col items-start justify-between text-left text-white bg-gradient-to-br from-[#3985FF] to-[#1769FF] shadow-[0_10px_24px_-8px_rgba(23,105,255,0.52)] active:scale-[0.98] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1769FF] focus-visible:ring-offset-2"
          >
            <div className="w-11 h-11 rounded-2xl bg-white/20 flex items-center justify-center">
              <Upload className="w-5 h-5" strokeWidth={2.3} />
            </div>
            <div className="mt-3">
              <p className="text-[15px] font-bold leading-tight">Upload Image</p>
              <p className="text-[11.5px] text-white/85 mt-0.5 leading-snug">PNG, JPG, WebP</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('scanner')}
            className="group relative overflow-hidden rounded-[22px] p-4 min-h-[126px] flex flex-col items-start justify-between text-left text-white bg-gradient-to-br from-[#1769FF] to-[#0E46B8] shadow-[0_10px_24px_-8px_rgba(14,70,184,0.5)] active:scale-[0.98] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1769FF] focus-visible:ring-offset-2"
          >
            <div className="w-11 h-11 rounded-2xl bg-white/20 flex items-center justify-center">
              <Camera className="w-5 h-5" strokeWidth={2.3} />
            </div>
            <div className="mt-3">
              <p className="text-[15px] font-bold leading-tight">Live Scanner</p>
              <p className="text-[11.5px] text-white/85 mt-0.5 leading-snug">Camera detection</p>
            </div>
          </button>
        </section>

        {/* Secondary Tools: QR Generator & Batch Scan */}
        <section className="grid grid-cols-2 gap-3" aria-label="Additional QR tools">
          <button
            type="button"
            onClick={() => onNavigate('generator')}
            className="min-h-[60px] rounded-2xl px-3.5 py-3 flex items-center gap-3 text-left bg-white dark:bg-[#111B30] border border-slate-200/80 dark:border-slate-800 hover:border-[#1769FF]/40 dark:hover:border-[#3985FF]/50 transition-colors active:scale-[0.99]"
          >
            <div className="w-9 h-9 rounded-xl bg-[#1769FF]/12 dark:bg-[#3985FF]/18 text-[#1769FF] dark:text-[#5B9BFF] flex items-center justify-center shrink-0">
              <QrCode className="w-[18px] h-[18px]" />
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-[#0B1528] dark:text-white leading-tight truncate">QR Generator</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">Custom styles</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('batch')}
            className="min-h-[60px] rounded-2xl px-3.5 py-3 flex items-center gap-3 text-left bg-white dark:bg-[#111B30] border border-slate-200/80 dark:border-slate-800 hover:border-[#1769FF]/40 dark:hover:border-[#3985FF]/50 transition-colors active:scale-[0.99]"
          >
            <div className="w-9 h-9 rounded-xl bg-cyan-500/12 dark:bg-cyan-400/18 text-cyan-700 dark:text-cyan-400 flex items-center justify-center shrink-0">
              <Layers className="w-[18px] h-[18px]" />
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-[#0B1528] dark:text-white leading-tight truncate">Batch Scan</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">Multiple images</p>
            </div>
          </button>
        </section>

        {/* Real Local Activity Card */}
        <section
          aria-label="Scan activity statistics"
          className="rounded-[22px] p-4 bg-white dark:bg-[#111B30] border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-4"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              <BarChart3 className="w-3.5 h-3.5 text-[#1769FF] dark:text-[#3985FF]" />
              <span className="text-xs font-medium">Total Scans</span>
            </div>
            <div className="flex items-baseline gap-2.5 mt-1">
              <span className="text-[28px] font-extrabold tracking-tight text-[#0B1528] dark:text-white tabular-nums leading-none">
                {history.length}
              </span>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                {todayCount} today
              </span>
            </div>
          </div>

          {/* 7-day real mini bar chart */}
          <div className="flex items-end gap-1.5 h-12 shrink-0" aria-label="Last 7 days scan counts">
            {activity.map((day, idx) => {
              const pct = day.count === 0 ? 14 : Math.max(26, Math.round((day.count / maxDay) * 100));
              return (
                <div key={`${day.label}-${idx}`} className="flex flex-col items-center gap-1 h-full justify-end">
                  <div
                    title={`${day.count} scan${day.count === 1 ? '' : 's'}`}
                    style={{ height: `${pct}%` }}
                    className={`w-2.5 rounded-full transition-all duration-300 ${
                      day.count === 0
                        ? 'bg-slate-200 dark:bg-slate-700/80'
                        : day.isToday
                          ? 'bg-[#1769FF] dark:bg-[#3985FF]'
                          : 'bg-[#1769FF]/45 dark:bg-[#3985FF]/50'
                    }`}
                  />
                  <span className="text-[9px] font-medium text-slate-400 dark:text-slate-500 leading-none">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Recent Scans */}
        <section aria-label="Recent scans">
          <div className="flex items-center justify-between mb-2.5 px-0.5">
            <h3 className="text-[14.5px] font-bold text-[#0B1528] dark:text-white">Recent Scans</h3>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs font-semibold text-[#1769FF] dark:text-[#3985FF] hover:underline py-1"
            >
              View All
            </button>
          </div>

          {recentScans.length === 0 ? (
            <div className="rounded-2xl p-4 bg-white dark:bg-[#111B30] border border-dashed border-slate-300 dark:border-slate-700 text-center">
              <p className="text-[13px] font-semibold text-slate-700 dark:text-slate-300">No scans yet</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Your decoded QR results will appear here and stay saved on this device.
              </p>
            </div>
          ) : (
            <div className="rounded-[22px] bg-white dark:bg-[#111B30] border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
              {recentScans.map((record) => (
                <button
                  key={record.id}
                  type="button"
                  onClick={() => onOpenRecord(record)}
                  className="w-full min-h-[64px] px-3.5 py-2.5 flex items-center gap-3 text-left hover:bg-slate-50 dark:hover:bg-[#17233D] transition-colors"
                >
                  <ContentTypeIcon type={record.parsed.type} size="sm" />
                  <div className="flex-1 min-w-0">
                    <p className="text-[13.5px] font-semibold text-[#0B1528] dark:text-white truncate">
                      {record.parsed.title}
                    </p>
                    <p className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {record.parsed.typeLabel} · {formatRelativeTime(record.timestamp)}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Quick Access Grid */}
        <section aria-label="Quick access">
          <h3 className="text-[14.5px] font-bold text-[#0B1528] dark:text-white mb-2.5 px-0.5">
            Quick Access
          </h3>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="min-h-[54px] rounded-2xl px-3.5 py-3 flex items-center gap-2.5 bg-rose-500/8 dark:bg-[#111B30] border border-rose-200/60 dark:border-slate-800 hover:bg-rose-500/12 dark:hover:bg-[#17233D] transition-colors"
            >
              <History className="w-[18px] h-[18px] text-rose-500 shrink-0" />
              <span className="text-[13.5px] font-semibold text-[#0B1528] dark:text-white">History</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="min-h-[54px] rounded-2xl px-3.5 py-3 flex items-center gap-2.5 bg-[#1769FF]/8 dark:bg-[#111B30] border border-[#1769FF]/15 dark:border-slate-800 hover:bg-[#1769FF]/12 dark:hover:bg-[#17233D] transition-colors"
            >
              <Settings className="w-[18px] h-[18px] text-[#1769FF] dark:text-[#3985FF] shrink-0" />
              <span className="text-[13.5px] font-semibold text-[#0B1528] dark:text-white">Settings</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="min-h-[54px] rounded-2xl px-3.5 py-3 flex items-center gap-2.5 bg-sky-500/8 dark:bg-[#111B30] border border-sky-200/60 dark:border-slate-800 hover:bg-sky-500/12 dark:hover:bg-[#17233D] transition-colors"
            >
              <Info className="w-[18px] h-[18px] text-sky-600 dark:text-sky-400 shrink-0" />
              <span className="text-[13.5px] font-semibold text-[#0B1528] dark:text-white">About</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('premium')}
              className="min-h-[54px] rounded-2xl px-3.5 py-3 flex items-center gap-2.5 bg-amber-500/10 dark:bg-[#111B30] border border-amber-200/70 dark:border-slate-800 hover:bg-amber-500/16 dark:hover:bg-[#17233D] transition-colors"
            >
              <Crown className="w-[18px] h-[18px] text-amber-600 dark:text-amber-400 shrink-0" />
              <span className="text-[13.5px] font-semibold text-[#0B1528] dark:text-white">Premium</span>
            </button>
          </div>
        </section>
      </main>
    </div>
  );
};
