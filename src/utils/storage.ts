import type { AppSettings, ScanRecord, ScanSource, ParsedQRContent } from '../types/qr';

const HISTORY_KEY = 'qr_scanner_pro_history_v1';
const SETTINGS_KEY = 'qr_scanner_pro_settings_v1';
const MAX_HISTORY_ITEMS = 250;

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  vibration: true,
  sound: true,
  autoSwitchHistory: false,
  saveWifiPasswords: false,
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      const prefersDark =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      return { ...DEFAULT_SETTINGS, theme: prefersDark ? 'dark' : 'light' };
    }
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      vibration: typeof parsed.vibration === 'boolean' ? parsed.vibration : DEFAULT_SETTINGS.vibration,
      sound: typeof parsed.sound === 'boolean' ? parsed.sound : DEFAULT_SETTINGS.sound,
      autoSwitchHistory:
        typeof parsed.autoSwitchHistory === 'boolean'
          ? parsed.autoSwitchHistory
          : DEFAULT_SETTINGS.autoSwitchHistory,
      saveWifiPasswords:
        typeof parsed.saveWifiPasswords === 'boolean'
          ? parsed.saveWifiPasswords
          : DEFAULT_SETTINGS.saveWifiPasswords,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function sanitizeRecordForStorage(
  parsed: ParsedQRContent,
  saveWifiPasswords: boolean,
): ParsedQRContent {
  if (parsed.type === 'wifi' && parsed.wifi && !saveWifiPasswords && parsed.wifi.password) {
    return {
      ...parsed,
      raw: `WIFI:S:${parsed.wifi.ssid};T:${parsed.wifi.security};P:[REDACTED];;`,
      wifi: {
        ...parsed.wifi,
        password: '',
        passwordRedacted: true,
      },
    };
  }
  return parsed;
}

export function createScanRecord(
  parsed: ParsedQRContent,
  source: ScanSource,
  saveWifiPasswords: boolean,
): ScanRecord {
  const id =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  return {
    id,
    timestamp: Date.now(),
    source,
    parsed: sanitizeRecordForStorage(parsed, saveWifiPasswords),
  };
}

export function loadHistory(): ScanRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ScanRecord =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.timestamp === 'number' &&
        Boolean(item.parsed) &&
        typeof item.parsed.raw === 'string',
    );
  } catch {
    return [];
  }
}

export function saveHistory(records: ScanRecord[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(records.slice(0, MAX_HISTORY_ITEMS)));
  } catch {
    // Ignore quota failures
  }
}

export function clearStoredHistory(): void {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // Ignore
  }
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy textarea copy
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export async function shareContent(title: string, text: string): Promise<'shared' | 'copied' | 'cancelled'> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'cancelled';
      }
    }
  }
  const copied = await copyTextToClipboard(text);
  return copied ? 'copied' : 'cancelled';
}

export function downloadTextFile(filename: string, content: string, mimeType = 'text/plain;charset=utf-8'): void {
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeName;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function formatRelativeTime(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const timeStr = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 86_400_000;

  if (timestamp >= startOfToday) return `Today, ${timeStr}`;
  if (timestamp >= startOfYesterday) return `Yesterday, ${timeStr}`;
  return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}

export function getSevenDayActivity(records: ScanRecord[]): { label: string; count: number; isToday: boolean }[] {
  const result: { label: string; count: number; isToday: boolean }[] = [];
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

  for (let offset = 6; offset >= 0; offset--) {
    const dayStart = startOfToday - offset * 86_400_000;
    const dayEnd = dayStart + 86_400_000;
    const dayDate = new Date(dayStart);
    const label = dayDate.toLocaleDateString([], { weekday: 'narrow' });
    const count = records.filter((r) => r.timestamp >= dayStart && r.timestamp < dayEnd).length;
    result.push({ label, count, isToday: offset === 0 });
  }
  return result;
}
