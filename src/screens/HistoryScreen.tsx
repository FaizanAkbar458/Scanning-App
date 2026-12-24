import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Trash2,
  Search,
  ChevronRight,
  Copy,
  X,
  ScanLine,
} from 'lucide-react';
import type { QRContentType, ScanRecord } from '../types/qr';
import { ContentTypeIcon } from '../components/ContentTypeIcon';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { formatRelativeTime } from '../utils/storage';

interface HistoryScreenProps {
  history: ScanRecord[];
  onBack: () => void;
  onOpenRecord: (record: ScanRecord) => void;
  onDeleteRecord: (id: string) => void;
  onClearAll: () => void;
  onCopy: (text: string, label?: string) => void;
  onScanNow: () => void;
}

const FILTER_OPTIONS: { id: 'all' | QRContentType; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'url', label: 'URL' },
  { id: 'text', label: 'Text' },
  { id: 'wifi', label: 'Wi-Fi' },
  { id: 'email', label: 'Email' },
  { id: 'phone', label: 'Phone' },
  { id: 'contact', label: 'Contact' },
  { id: 'location', label: 'Maps' },
];

export const HistoryScreen: React.FC<HistoryScreenProps> = ({
  history,
  onBack,
  onOpenRecord,
  onDeleteRecord,
  onClearAll,
  onCopy,
  onScanNow,
}) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | QRContentType>('all');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return history.filter((rec) => {
      if (filter !== 'all' && rec.parsed.type !== filter) return false;
      if (!q) return true;
      return (
        rec.parsed.title.toLowerCase().includes(q) ||
        rec.parsed.preview.toLowerCase().includes(q) ||
        rec.parsed.typeLabel.toLowerCase().includes(q)
      );
    });
  }, [history, query, filter]);

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-[#F5F8FF] dark:bg-[#080E1D] relative">
      {/* Header */}
      <header className="shrink-0 h-14 px-3 flex items-center justify-between border-b border-slate-200/70 dark:border-slate-800/70 bg-white/80 dark:bg-[#0D1629]/80 backdrop-blur-md">
        <button
          type="button"
          onClick={onBack}
          aria-label="Go back"
          className="w-10 h-10 rounded-xl flex items-center justify-center text-[#0B1528] dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-[16px] font-bold text-[#0B1528] dark:text-white">Scan History</h1>
        <button
          type="button"
          disabled={history.length === 0}
          onClick={() => setConfirmClearOpen(true)}
          aria-label="Clear all history"
          className="w-10 h-10 rounded-xl flex items-center justify-center text-[#F04452] hover:bg-[#F04452]/10 disabled:opacity-35"
        >
          <Trash2 className="w-[18px] h-[18px]" />
        </button>
      </header>

      {/* Search & Filters */}
      {history.length > 0 && (
        <div className="shrink-0 px-4 pt-3 pb-2 space-y-2.5 bg-[#F5F8FF] dark:bg-[#080E1D]">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search scanned items…"
              aria-label="Search scan history"
              className="w-full min-h-[42px] pl-10 pr-9 rounded-xl bg-white dark:bg-[#111B30] border border-slate-200 dark:border-slate-800 text-sm text-[#0B1528] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1769FF]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 absolute right-2 top-1/2 -translate-y-1/2"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {FILTER_OPTIONS.map((opt) => {
              const active = filter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilter(opt.id)}
                  className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#1769FF] text-white'
                      : 'bg-white dark:bg-[#111B30] text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-[#17233D]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* List */}
      <main className="flex-1 min-h-0 overflow-y-auto app-scroll px-4 pt-1 pb-4 space-y-2.5 animate-screen-enter">
        {history.length === 0 ? (
          <div className="h-full min-h-[280px] flex flex-col items-center justify-center text-center px-6">
            <div className="w-14 h-14 rounded-2xl bg-[#1769FF]/12 text-[#1769FF] dark:text-[#3985FF] flex items-center justify-center mb-3">
              <ScanLine className="w-7 h-7" />
            </div>
            <h2 className="text-base font-bold text-[#0B1528] dark:text-white">No scan history yet</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-[240px]">
              Everything you scan stays stored privately on this device and survives refreshes.
            </p>
            <button
              type="button"
              onClick={onScanNow}
              className="mt-5 min-h-[44px] px-5 rounded-xl bg-[#1769FF] hover:bg-[#0F4EC9] text-white text-sm font-bold"
            >
              Start Scanning
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">No matching records</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Try a different keyword or select the &ldquo;All&rdquo; filter.
            </p>
          </div>
        ) : (
          filtered.map((record) => (
            <div
              key={record.id}
              className="rounded-2xl bg-white dark:bg-[#111B30] border border-slate-200/80 dark:border-slate-800 px-3 py-2.5 flex items-center gap-2.5"
            >
              <button
                type="button"
                onClick={() => onOpenRecord(record)}
                className="flex-1 min-w-0 flex items-center gap-3 text-left"
              >
                <ContentTypeIcon type={record.parsed.type} size="sm" />
                <div className="flex-1 min-w-0">
                  <p className="text-[13.5px] font-bold text-[#0B1528] dark:text-white truncate">
                    {record.parsed.title}
                  </p>
                  <p className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {record.parsed.typeLabel} · {formatRelativeTime(record.timestamp)}
                  </p>
                </div>
              </button>

              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onCopy(record.parsed.raw, 'Copied to clipboard')}
                  aria-label="Copy item"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-[#1769FF] hover:bg-[#1769FF]/10"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteRecord(record.id)}
                  aria-label="Delete item"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-[#F04452] hover:bg-[#F04452]/10"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenRecord(record)}
                  aria-label="Open details"
                  className="w-7 h-8 rounded-lg flex items-center justify-center text-slate-400"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </main>

      {/* Bottom Clear All CTA */}
      {history.length > 0 && (
        <div className="shrink-0 px-4 pt-2 pb-3 bg-[#F5F8FF] dark:bg-[#080E1D] border-t border-slate-200/50 dark:border-slate-800/50">
          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            className="w-full min-h-[46px] rounded-2xl bg-[#1769FF] hover:bg-[#0F4EC9] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear All History ({history.length})</span>
          </button>
        </div>
      )}

      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear all scan history?"
        description="This permanently removes every saved scan record from this device. This action cannot be undone."
        confirmLabel="Clear All"
        destructive
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          onClearAll();
          setConfirmClearOpen(false);
        }}
      />
    </div>
  );
};
