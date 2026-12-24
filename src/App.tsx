import { useCallback, useEffect, useRef, useState } from 'react';
import type { AppRoute, AppSettings, ScanRecord, ScanSource } from './types/qr';
import { PhoneFrame } from './components/PhoneFrame';
import { BottomNav } from './components/BottomNav';
import { OfflineBanner } from './components/PWAInstallRow';
import { Toast, type ToastMessage } from './components/Toast';
import { HomeScreen } from './screens/HomeScreen';
import { UploadScreen } from './screens/UploadScreen';
import { BatchScanScreen } from './screens/BatchScanScreen';
import { ScannerScreen } from './screens/ScannerScreen';
import { GeneratorScreen } from './screens/GeneratorScreen';
import { ResultScreen } from './screens/ResultScreen';
import { HistoryScreen } from './screens/HistoryScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { AboutScreen } from './screens/AboutScreen';
import { PremiumScreen } from './screens/PremiumScreen';
import { parseQRContent } from './utils/qrParser';
import {
  clearStoredHistory,
  copyTextToClipboard,
  createScanRecord,
  loadHistory,
  loadSettings,
  saveHistory,
  saveSettings,
  shareContent,
} from './utils/storage';
import { playScanSound, triggerScanVibration } from './utils/feedback';

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [history, setHistory] = useState<ScanRecord[]>(() => loadHistory());
  const [routeStack, setRouteStack] = useState<AppRoute[]>(['home']);
  const [activeRecord, setActiveRecord] = useState<ScanRecord | null>(null);
  const [lastScanRoute, setLastScanRoute] = useState<'scanner' | 'upload'>('scanner');
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const currentRoute = routeStack[routeStack.length - 1] ?? 'home';

  // Sync Tailwind dark class and theme-color meta tag
  useEffect(() => {
    const isDark = settings.theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#080E1D' : '#1769FF');
    }
    saveSettings(settings);
  }, [settings]);

  // Persist history changes
  useEffect(() => {
    saveHistory(history);
  }, [history]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), text, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2400);
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    if (next === 'scanner' || next === 'upload') {
      setLastScanRoute(next);
    }
    setRouteStack((prev) => {
      if (prev[prev.length - 1] === next) return prev;
      if (next === 'home') return ['home'];
      // Keep bottom-nav destinations shallow so Back feels native
      const rootTabs: AppRoute[] = ['home', 'history', 'settings', 'generator'];
      if (rootTabs.includes(next)) {
        return ['home', next];
      }
      return [...prev, next];
    });
  }, []);

  const goBack = useCallback(() => {
    setRouteStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : ['home']));
  }, []);

  const handleDecoded = useCallback(
    (rawText: string, source: ScanSource) => {
      const parsed = parseQRContent(rawText);
      const id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      const liveRecord: ScanRecord = {
        id,
        timestamp: Date.now(),
        source,
        parsed,
      };
      // Save sanitized copy to persistent history (Wi-Fi password redacted by default)
      const persistedRecord: ScanRecord = {
        ...liveRecord,
        parsed: createScanRecord(parsed, source, settings.saveWifiPasswords).parsed,
      };

      triggerScanVibration(settings.vibration);
      playScanSound(settings.sound);
      setHistory((prev) => [persistedRecord, ...prev]);
      setActiveRecord(liveRecord);
      setLastScanRoute(source === 'camera' ? 'scanner' : 'upload');
      setRouteStack((prev) => {
        // Avoid piling scanner/upload -> result -> scanner loops
        const trimmed = prev.filter((r) => r !== 'result');
        return [...trimmed, 'result'];
      });
    },
    [settings.saveWifiPasswords, settings.sound, settings.vibration],
  );

  const handleBatchRecordsCreated = useCallback((records: ScanRecord[]) => {
    if (records.length === 0) return;
    setHistory((prev) => [...[...records].reverse(), ...prev]);
  }, []);

  const handleOpenRecord = useCallback((record: ScanRecord) => {
    setActiveRecord(record);
    setRouteStack((prev) => [...prev.filter((r) => r !== 'result'), 'result']);
  }, []);

  const handleDeleteRecord = useCallback(
    (id: string) => {
      setHistory((prev) => prev.filter((r) => r.id !== id));
      showToast('Record deleted', 'info');
    },
    [showToast],
  );

  const handleClearAll = useCallback(() => {
    setHistory([]);
    clearStoredHistory();
    showToast('All scan history cleared', 'info');
  }, [showToast]);

  const handleUpdateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleCopy = useCallback(
    async (text: string, label = 'Copied to clipboard') => {
      const ok = await copyTextToClipboard(text);
      showToast(ok ? label : 'Copy failed — try selecting the text manually', ok ? 'success' : 'error');
    },
    [showToast],
  );

  const handleShare = useCallback(
    async (title: string, text: string) => {
      const outcome = await shareContent(title, text);
      if (outcome === 'copied') {
        showToast('Copied for sharing');
      } else if (outcome === 'shared') {
        showToast('Shared');
      }
    },
    [showToast],
  );

  const showBottomNav =
    currentRoute === 'home' ||
    currentRoute === 'upload' ||
    currentRoute === 'batch' ||
    currentRoute === 'generator' ||
    currentRoute === 'history' ||
    currentRoute === 'settings';

  const darkStatusContent =
    settings.theme === 'dark' ||
    currentRoute === 'scanner' ||
    currentRoute === 'about' ||
    currentRoute === 'premium';

  return (
    <PhoneFrame darkStatusContent={darkStatusContent}>
      <OfflineBanner />
      <Toast toast={toast} />

      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {currentRoute === 'home' && (
          <HomeScreen
            history={history}
            onNavigate={navigate}
            onOpenRecord={handleOpenRecord}
          />
        )}

        {currentRoute === 'upload' && (
          <UploadScreen
            onBack={goBack}
            onDecoded={handleDecoded}
            onNavigate={navigate}
          />
        )}

        {currentRoute === 'batch' && (
          <BatchScanScreen
            saveWifiPasswords={settings.saveWifiPasswords}
            onBack={goBack}
            onRecordsCreated={handleBatchRecordsCreated}
            onOpenRecord={handleOpenRecord}
            onCopy={(text, label) => void handleCopy(text, label)}
            onShare={(title, text) => void handleShare(title, text)}
          />
        )}

        {currentRoute === 'scanner' && (
          <ScannerScreen
            onBack={goBack}
            onDecoded={handleDecoded}
            onOpenUpload={() => navigate('upload')}
          />
        )}

        {currentRoute === 'generator' && (
          <GeneratorScreen
            onBack={goBack}
            onNotify={showToast}
          />
        )}

        {currentRoute === 'result' && activeRecord && (
          <ResultScreen
            record={activeRecord}
            onBack={goBack}
            onScanAgain={() => navigate(lastScanRoute)}
            onHome={() => navigate('home')}
            onCopy={(text, label) => void handleCopy(text, label)}
            onShare={(title, text) => void handleShare(title, text)}
            onNotify={(msg) => showToast(msg)}
          />
        )}

        {currentRoute === 'history' && (
          <HistoryScreen
            history={history}
            onBack={goBack}
            onOpenRecord={handleOpenRecord}
            onDeleteRecord={handleDeleteRecord}
            onClearAll={handleClearAll}
            onCopy={(text, label) => void handleCopy(text, label)}
            onScanNow={() => navigate('scanner')}
          />
        )}

        {currentRoute === 'settings' && (
          <SettingsScreen
            settings={settings}
            historyCount={history.length}
            onUpdateSettings={handleUpdateSettings}
            onClearHistory={handleClearAll}
            onNavigate={navigate}
          />
        )}

        {currentRoute === 'about' && <AboutScreen onBack={goBack} />}

        {currentRoute === 'premium' && <PremiumScreen onBack={goBack} />}
      </div>

      {showBottomNav && <BottomNav currentRoute={currentRoute} onNavigate={navigate} />}
    </PhoneFrame>
  );
}
