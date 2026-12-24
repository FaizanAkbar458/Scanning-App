import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Layers,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Copy,
  Share2,
  ExternalLink,
  Trash2,
  RotateCcw,
  Plus,
} from 'lucide-react';
import { decodeQRCodesFromFile, isSupportedImageFile } from '../utils/qrDecoder';
import { parseQRContent } from '../utils/qrParser';
import { createScanRecord } from '../utils/storage';
import type { ScanRecord } from '../types/qr';
import { ContentTypeIcon } from '../components/ContentTypeIcon';

interface BatchItem {
  id: string;
  file: File;
  previewUrl: string;
  status: 'queued' | 'processing' | 'done' | 'error';
  error?: string;
  records: ScanRecord[];
}

interface BatchScanScreenProps {
  saveWifiPasswords: boolean;
  onBack: () => void;
  onRecordsCreated: (records: ScanRecord[]) => void;
  onOpenRecord: (record: ScanRecord) => void;
  onCopy: (text: string, label?: string) => void;
  onShare: (title: string, text: string) => void;
}

export const BatchScanScreen: React.FC<BatchScanScreenProps> = ({
  saveWifiPasswords,
  onBack,
  onRecordsCreated,
  onOpenRecord,
  onCopy,
  onShare,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const itemsRef = useRef<BatchItem[]>([]);
  const processingRef = useRef(false);
  const cancelRef = useRef(false);

  const [items, setItems] = useState<BatchItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(0);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    return () => {
      cancelRef.current = true;
      itemsRef.current.forEach((it) => URL.revokeObjectURL(it.previewUrl));
    };
  }, []);

  const processQueue = async (queue: BatchItem[]) => {
    if (processingRef.current) return;
    processingRef.current = true;
    cancelRef.current = false;
    setIsProcessing(true);

    const pending = queue.filter((i) => i.status === 'queued');
    let processedCount = 0;

    for (const target of pending) {
      if (cancelRef.current) break;
      processedCount += 1;
      setActiveIndex(processedCount);

      setItems((prev) =>
        prev.map((it) => (it.id === target.id ? { ...it, status: 'processing', error: undefined } : it)),
      );

      // Yield briefly so UI renders progress smoothly on mobile browsers
      await new Promise((r) => setTimeout(r, 40));

      if (!isSupportedImageFile(target.file)) {
        setItems((prev) =>
          prev.map((it) =>
            it.id === target.id
              ? { ...it, status: 'error', error: 'Unsupported format (use PNG, JPG, JPEG, or WebP).' }
              : it,
          ),
        );
        continue;
      }

      try {
        const outcome = await decodeQRCodesFromFile(target.file);
        if (outcome.results.length === 0) {
          setItems((prev) =>
            prev.map((it) =>
              it.id === target.id
                ? { ...it, status: 'error', error: 'No readable QR code found in this image.' }
                : it,
            ),
          );
        } else {
          const newRecords = outcome.results.map((raw) =>
            createScanRecord(parseQRContent(raw), 'image', saveWifiPasswords),
          );
          onRecordsCreated(newRecords);
          setItems((prev) =>
            prev.map((it) =>
              it.id === target.id ? { ...it, status: 'done', records: newRecords } : it,
            ),
          );
        }
      } catch (err) {
        setItems((prev) =>
          prev.map((it) =>
            it.id === target.id
              ? {
                  ...it,
                  status: 'error',
                  error: err instanceof Error ? err.message : 'Unable to decode this file.',
                }
              : it,
          ),
        );
      }
    }

    processingRef.current = false;
    setIsProcessing(false);
  };

  const addFiles = (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    const created: BatchItem[] = incoming.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      previewUrl: URL.createObjectURL(file),
      status: 'queued',
      records: [],
    }));

    const nextQueue = [...itemsRef.current, ...created];
    setItems(nextQueue);
    void processQueue(nextQueue);
  };

  const retryItem = (id: string) => {
    const nextQueue = itemsRef.current.map((it) =>
      it.id === id ? { ...it, status: 'queued' as const, error: undefined } : it,
    );
    setItems(nextQueue);
    void processQueue(nextQueue);
  };

  const removeItem = (id: string) => {
    const found = itemsRef.current.find((it) => it.id === id);
    if (found) URL.revokeObjectURL(found.previewUrl);
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const clearQueue = () => {
    cancelRef.current = true;
    itemsRef.current.forEach((it) => URL.revokeObjectURL(it.previewUrl));
    setItems([]);
    setActiveIndex(0);
    if (inputRef.current) inputRef.current.value = '';
  };

  const completedCount = items.filter((i) => i.status === 'done' || i.status === 'error').length;
  const decodedCount = items.reduce((acc, i) => acc + i.records.length, 0);
  const errorCount = items.filter((i) => i.status === 'error').length;
  const progressPct = items.length === 0 ? 0 : Math.round((completedCount / items.length) * 100);

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-[#F5F8FF] dark:bg-[#080E1D]">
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
        <h1 className="text-[16px] font-bold text-[#0B1528] dark:text-white">Batch Scan</h1>
        <button
          type="button"
          disabled={items.length === 0}
          onClick={clearQueue}
          aria-label="Clear batch queue"
          className="w-10 h-10 rounded-xl flex items-center justify-center text-[#F04452] hover:bg-[#F04452]/10 disabled:opacity-35"
        >
          <Trash2 className="w-[18px] h-[18px]" />
        </button>
      </header>

      <main className="flex-1 min-h-0 overflow-y-auto app-scroll p-4 space-y-4 animate-screen-enter">
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
          onChange={(e) => {
            if (e.target.files) addFiles(e.target.files);
            e.target.value = '';
          }}
          className="sr-only"
          aria-label="Select multiple QR code images"
        />

        {/* Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer.files) addFiles(e.dataTransfer.files);
          }}
          className={`rounded-[22px] p-5 border-2 border-dashed text-center transition-colors ${
            isDragging
              ? 'border-[#1769FF] bg-[#1769FF]/10'
              : 'border-[#3985FF]/45 dark:border-[#3985FF]/35 bg-white dark:bg-[#111B30]'
          }`}
        >
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/14 text-cyan-700 dark:text-cyan-400 flex items-center justify-center mx-auto mb-3">
            <Layers className="w-6 h-6" />
          </div>
          <p className="text-[15px] font-bold text-[#0B1528] dark:text-white">
            Select Multiple Images
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-[240px] mx-auto">
            Images are processed sequentially on your device. Valid QR codes are saved automatically.
          </p>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="mt-4 min-h-[44px] px-5 rounded-xl bg-[#1769FF] hover:bg-[#0F4EC9] text-white text-sm font-bold inline-flex items-center gap-2 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>{items.length > 0 ? 'Add More Images' : 'Choose Images'}</span>
          </button>
        </div>

        {/* Summary & Progress */}
        {items.length > 0 && (
          <section className="rounded-2xl p-3.5 bg-white dark:bg-[#111B30] border border-slate-200/80 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#0B1528] dark:text-white flex items-center gap-1.5">
                {isProcessing ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1769FF]" />
                    <span>Processing image {activeIndex}…</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#16C784]" />
                    <span>Queue complete</span>
                  </>
                )}
              </span>
              <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                {completedCount}/{items.length} · {decodedCount} decoded
                {errorCount > 0 ? ` · ${errorCount} failed` : ''}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                style={{ width: `${progressPct}%` }}
                className="h-full rounded-full bg-gradient-to-r from-[#3985FF] to-[#1769FF] transition-all duration-300"
              />
            </div>
          </section>
        )}

        {/* Combined Results List */}
        {items.length > 0 && (
          <section className="space-y-2.5" aria-label="Batch results">
            {items.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl p-3 bg-white dark:bg-[#111B30] border border-slate-200/80 dark:border-slate-800 space-y-2.5"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={item.previewUrl}
                    alt={item.file.name}
                    className="w-11 h-11 rounded-xl object-cover bg-slate-100 dark:bg-slate-900 border border-slate-200/60 dark:border-slate-700 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-[#0B1528] dark:text-white truncate">
                      {item.file.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1">
                      {item.status === 'queued' && 'Waiting in queue…'}
                      {item.status === 'processing' && (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin text-[#1769FF]" />
                          <span>Scanning…</span>
                        </>
                      )}
                      {item.status === 'done' && (
                        <span className="text-[#12A36C] dark:text-[#16C784] font-semibold">
                          {item.records.length} QR code{item.records.length === 1 ? '' : 's'} decoded
                        </span>
                      )}
                      {item.status === 'error' && (
                        <span className="text-[#F04452] font-medium flex items-center gap-1 truncate">
                          <AlertCircle className="w-3 h-3 shrink-0" />
                          <span className="truncate">{item.error}</span>
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {item.status === 'error' && !isProcessing && (
                      <button
                        type="button"
                        onClick={() => retryItem(item.id)}
                        aria-label={`Retry ${item.file.name}`}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[#1769FF] hover:bg-[#1769FF]/10"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Remove ${item.file.name}`}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-[#F04452] hover:bg-[#F04452]/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Decoded QR entries with individual actions */}
                {item.records.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    {item.records.map((rec) => (
                      <div
                        key={rec.id}
                        className="rounded-xl p-2.5 bg-slate-50 dark:bg-[#0B1324] flex items-center gap-2.5"
                      >
                        <ContentTypeIcon type={rec.parsed.type} size="sm" />
                        <button
                          type="button"
                          onClick={() => onOpenRecord(rec)}
                          className="flex-1 min-w-0 text-left"
                        >
                          <p className="text-xs font-bold text-[#0B1528] dark:text-white truncate">
                            {rec.parsed.title}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {rec.parsed.typeLabel}
                          </p>
                        </button>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onCopy(rec.parsed.raw, 'Copied result')}
                            aria-label="Copy decoded content"
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onShare(rec.parsed.typeLabel, rec.parsed.raw)}
                            aria-label="Share decoded content"
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenRecord(rec)}
                            aria-label="Open scan details"
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#1769FF] dark:text-[#3985FF] hover:bg-[#1769FF]/10"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </section>
        )}
      </main>
    </div>
  );
};
