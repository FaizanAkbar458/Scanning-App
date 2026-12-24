import React, { useState } from 'react';
import {
  Moon,
  Sun,
  Vibrate,
  Volume2,
  Trash2,
  ShieldCheck,
  FileText,
  Info,
  Mail,
  ChevronRight,
  Crown,
  X,
  Lock,
} from 'lucide-react';
import { APP_VERSION, type AppRoute, type AppSettings } from '../types/qr';
import { BrandLogo } from '../components/BrandLogo';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PWAInstallRow } from '../components/PWAInstallRow';
import { playScanSound, triggerScanVibration } from '../utils/feedback';

interface SettingsScreenProps {
  settings: AppSettings;
  historyCount: number;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onClearHistory: () => void;
  onNavigate: (route: AppRoute) => void;
}

type InfoModalType = 'privacy' | 'terms' | 'feedback' | null;

const ToggleSwitch: React.FC<{ checked: boolean; onChange: (next: boolean) => void; label: string }> = ({
  checked,
  onChange,
  label,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    className={`w-12 h-7 rounded-full p-0.5 transition-colors duration-200 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1769FF] ${
      checked ? 'bg-[#1769FF]' : 'bg-slate-300 dark:bg-slate-700'
    }`}
  >
    <span
      className={`block w-6 h-6 rounded-full bg-white shadow-sm transition-transform duration-200 ${
        checked ? 'translate-x-5' : 'translate-x-0'
      }`}
    />
  </button>
);

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  settings,
  historyCount,
  onUpdateSettings,
  onClearHistory,
  onNavigate,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);
  const [activeModal, setActiveModal] = useState<InfoModalType>(null);

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-[#F5F8FF] dark:bg-[#080E1D] relative">
      {/* Header */}
      <header className="shrink-0 h-14 px-5 flex items-center gap-2.5 border-b border-slate-200/70 dark:border-slate-800/70 bg-white/80 dark:bg-[#0D1629]/80 backdrop-blur-md">
        <h1 className="text-[19px] font-extrabold tracking-tight text-[#0B1528] dark:text-white">
          Settings
        </h1>
      </header>

      <main className="flex-1 min-h-0 overflow-y-auto app-scroll p-4 space-y-4 animate-screen-enter">
        {/* Appearance */}
        <section className="rounded-[22px] bg-white dark:bg-[#111B30] border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
          <div className="min-h-[56px] px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-[#0B1528] dark:text-indigo-300 flex items-center justify-center shrink-0">
                <Moon className="w-[18px] h-[18px]" />
              </div>
              <span className="text-sm font-semibold text-[#0B1528] dark:text-white">Dark Mode</span>
            </div>
            <ToggleSwitch
              label="Toggle Dark Mode"
              checked={settings.theme === 'dark'}
              onChange={(next) => onUpdateSettings({ theme: next ? 'dark' : 'light' })}
            />
          </div>

          <div className="min-h-[56px] px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Sun className="w-[18px] h-[18px]" />
              </div>
              <span className="text-sm font-semibold text-[#0B1528] dark:text-white">Light Mode</span>
            </div>
            <ToggleSwitch
              label="Toggle Light Mode"
              checked={settings.theme === 'light'}
              onChange={(next) => onUpdateSettings({ theme: next ? 'light' : 'dark' })}
            />
          </div>
        </section>

        {/* Scanning Preferences */}
        <section className="rounded-[22px] bg-white dark:bg-[#111B30] border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
          <div className="min-h-[56px] px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#1769FF]/12 dark:bg-[#3985FF]/18 text-[#1769FF] dark:text-[#5B9BFF] flex items-center justify-center shrink-0">
                <Vibrate className="w-[18px] h-[18px]" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#0B1528] dark:text-white">Vibration Feedback</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">Haptic pulse on scan</p>
              </div>
            </div>
            <ToggleSwitch
              label="Toggle Vibration Feedback"
              checked={settings.vibration}
              onChange={(next) => {
                onUpdateSettings({ vibration: next });
                if (next) triggerScanVibration(true);
              }}
            />
          </div>

          <div className="min-h-[56px] px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-sky-500/12 dark:bg-sky-400/18 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                <Volume2 className="w-[18px] h-[18px]" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#0B1528] dark:text-white">Scan Sound</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">Subtle chime on decode</p>
              </div>
            </div>
            <ToggleSwitch
              label="Toggle Scan Sound"
              checked={settings.sound}
              onChange={(next) => {
                onUpdateSettings({ sound: next });
                if (next) playScanSound(true);
              }}
            />
          </div>

          <div className="min-h-[56px] px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#16C784]/12 text-[#0E9F68] dark:text-[#16C784] flex items-center justify-center shrink-0">
                <Lock className="w-[18px] h-[18px]" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#0B1528] dark:text-white">Save Wi-Fi Passwords</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">Off by default for privacy</p>
              </div>
            </div>
            <ToggleSwitch
              label="Save Wi-Fi passwords in history"
              checked={settings.saveWifiPasswords}
              onChange={(next) => onUpdateSettings({ saveWifiPasswords: next })}
            />
          </div>
        </section>

        {/* Data & Legal */}
        <section className="rounded-[22px] bg-white dark:bg-[#111B30] border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
          <PWAInstallRow />

          <button
            type="button"
            disabled={historyCount === 0}
            onClick={() => setConfirmClear(true)}
            className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 disabled:opacity-50 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#F04452]/12 text-[#F04452] flex items-center justify-center shrink-0">
                <Trash2 className="w-[18px] h-[18px]" />
              </div>
              <span className="text-sm font-semibold text-[#0B1528] dark:text-white">Clear Scan History</span>
            </div>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
              {historyCount} saved
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('privacy')}
            className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#16C784]/12 text-[#0E9F68] dark:text-[#16C784] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-[18px] h-[18px]" />
              </div>
              <span className="text-sm font-semibold text-[#0B1528] dark:text-white">Privacy Policy</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('terms')}
            className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                <FileText className="w-[18px] h-[18px]" />
              </div>
              <span className="text-sm font-semibold text-[#0B1528] dark:text-white">Terms &amp; Conditions</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('feedback')}
            className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#1769FF]/12 text-[#1769FF] dark:text-[#5B9BFF] flex items-center justify-center shrink-0">
                <Mail className="w-[18px] h-[18px]" />
              </div>
              <span className="text-sm font-semibold text-[#0B1528] dark:text-white">Send Feedback</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('premium')}
            className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-amber-500/14 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Crown className="w-[18px] h-[18px]" />
              </div>
              <span className="text-sm font-semibold text-[#0B1528] dark:text-white">Premium Roadmap</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('about')}
            className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                <Info className="w-[18px] h-[18px]" />
              </div>
              <span className="text-sm font-semibold text-[#0B1528] dark:text-white">About App</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>
        </section>

        {/* Version Footer Card */}
        <button
          type="button"
          onClick={() => onNavigate('about')}
          className="w-full rounded-[22px] p-4 bg-white dark:bg-[#111B30] border border-slate-200/80 dark:border-slate-800 flex items-center justify-center gap-3 hover:border-[#1769FF]/35 transition-colors"
        >
          <BrandLogo size={38} className="rounded-xl shrink-0" />
          <div className="text-left">
            <p className="text-sm font-extrabold text-[#0B1528] dark:text-white leading-tight">
              QR Scanner Pro
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
              Version {APP_VERSION}
            </p>
          </div>
        </button>
      </main>

      <ConfirmDialog
        open={confirmClear}
        title="Clear all scan history?"
        description="This removes every locally stored scan record on this device."
        confirmLabel="Clear All"
        destructive
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          onClearHistory();
          setConfirmClear(false);
        }}
      />

      {/* Info Modal Sheet */}
      {activeModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="absolute inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px]"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="w-full max-w-[344px] max-h-[80%] flex flex-col rounded-3xl bg-white dark:bg-[#111B30] border border-slate-200 dark:border-slate-700 p-5 shadow-2xl animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3 shrink-0">
              <h3 className="text-base font-bold text-[#0B1528] dark:text-white">
                {activeModal === 'privacy'
                  ? 'Privacy Policy'
                  : activeModal === 'terms'
                    ? 'Terms & Conditions'
                    : 'Send Feedback'}
              </h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Close"
                className="w-9 h-9 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto app-scroll text-xs leading-relaxed text-slate-600 dark:text-slate-300 space-y-2.5 pr-1">
              {activeModal === 'privacy' && (
                <>
                  <p>
                    <strong>Local-First Processing:</strong> All QR code decoding from live cameras and uploaded images runs entirely inside your browser or device. Images are never transmitted to external servers.
                  </p>
                  <p>
                    <strong>Local Storage:</strong> Scan history and theme/audio preferences are saved strictly in your device&apos;s local storage and can be wiped at any time via Clear Scan History.
                  </p>
                  <p>
                    <strong>Wi-Fi Passwords:</strong> By default, Wi-Fi passwords are redacted before records are saved to history. You may opt in inside Settings.
                  </p>
                  <p className="text-slate-400">
                    Placeholder note: Add your organization&apos;s official privacy contact email and legal jurisdiction before publishing to Google Play.
                  </p>
                </>
              )}
              {activeModal === 'terms' && (
                <>
                  <p>
                    <strong>Use at Your Discretion:</strong> QR Scanner Pro displays decoded content safely and blocks executable URL schemes, but you are responsible for verifying external websites before signing in or sharing sensitive data.
                  </p>
                  <p>
                    <strong>No Warranty:</strong> The app is provided as-is. Always inspect destinations carefully even when formatted with HTTPS.
                  </p>
                  <p className="text-slate-400">
                    Placeholder note: Replace with your finalized publisher terms and support address prior to store distribution.
                  </p>
                </>
              )}
              {activeModal === 'feedback' && (
                <>
                  <p>
                    Have a feature idea or noticed a bug? Before public release, configure your real support email address in this dialog.
                  </p>
                  <p className="font-mono text-[11px] bg-slate-100 dark:bg-slate-900 rounded-xl p-2.5 text-slate-700 dark:text-slate-200">
                    support@your-domain.example
                  </p>
                  <p className="text-slate-400">
                    No messages are transmitted from this build because no backend inbox is attached yet.
                  </p>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="mt-4 w-full min-h-[42px] rounded-xl bg-[#1769FF] text-white text-xs font-bold shrink-0"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
