import React, { useState } from 'react';
import { Download, Share, X, WifiOff } from 'lucide-react';
import { usePWAInstall, useOnlineStatus } from '../hooks/usePWAInstall';

export const PWAInstallRow: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="w-full min-h-[54px] flex items-center justify-between px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#1769FF]/12 dark:bg-[#3985FF]/18 text-[#1769FF] dark:text-[#5B9BFF] flex items-center justify-center shrink-0">
            <Download className="w-[18px] h-[18px]" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#0B1528] dark:text-white truncate">Install App</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">Add to your home screen</p>
          </div>
        </div>
        <span className="text-xs font-semibold text-[#1769FF] dark:text-[#3985FF] shrink-0">Install</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="w-full min-h-[54px] flex items-center justify-between px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#1769FF]/12 dark:bg-[#3985FF]/18 text-[#1769FF] dark:text-[#5B9BFF] flex items-center justify-center shrink-0">
              <Share className="w-[18px] h-[18px]" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#0B1528] dark:text-white truncate">Install on iOS</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">Safari home screen guide</p>
            </div>
          </div>
          <span className="text-xs font-semibold text-[#1769FF] dark:text-[#3985FF] shrink-0">Guide</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            className="absolute inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px]"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-[340px] rounded-3xl bg-white dark:bg-[#111B30] border border-slate-200 dark:border-slate-700 p-5 shadow-2xl animate-sheet-up"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold text-[#0B1528] dark:text-white">Install on iPhone or iPad</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close instructions"
                  className="w-9 h-9 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300 list-decimal list-inside">
                <li>Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.</li>
                <li>Scroll down and select <strong>Add to Home Screen</strong>.</li>
                <li>Tap <strong>Add</strong> to launch QR Scanner Pro like an app.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-[#1769FF] text-white text-sm font-semibold"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineBanner: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="shrink-0 flex items-center justify-center gap-2 px-4 py-1.5 bg-amber-500 text-slate-950 text-xs font-semibold"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline mode — Local scanning &amp; history stay available</span>
    </div>
  );
};
