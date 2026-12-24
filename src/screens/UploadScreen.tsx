import React, { useRef, useState, useCallback, useEffect } from 'react';
import {
  ArrowLeft,
  ImagePlus,
  CheckCircle2,
  Lightbulb,
  Loader2,
  AlertCircle,
  RotateCcw,
  Layers,
  ChevronRight,
} from 'lucide-react';
import { decodeQRCodesFromFile, isSupportedImageFile } from '../utils/qrDecoder';
import { parseQRContent } from '../utils/qrParser';
import type { AppRoute, ParsedQRContent } from '../types/qr';
import { ContentTypeIcon } from '../components/ContentTypeIcon';

interface UploadScreenProps {
  onBack: () => void;
  onDecoded: (rawText: string, source: 'image') => void;
  onNavigate: (route: AppRoute) => void;
}

export const UploadScreen: React.FC<UploadScreenProps> = ({
  onBack,
  onDecoded,
  onNavigate,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const processingRef = useRef(false);

  const [isDragging, setIsDragging] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'multiple'>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [multipleResults, setMultipleResults] = useState<ParsedQRContent[]>([]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const resetPicker = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setFileName('');
    setStatus('idle');
    setErrorMessage('');
    setMultipleResults([]);
    processingRef.current = false;
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleFile = useCallback(
    async (file: File) => {
      if (processingRef.current) return;
      processingRef.current = true;
      setMultipleResults([]);
      setErrorMessage('');

      if (!isSupportedImageFile(file)) {
        setStatus('error');
        setFileName(file.name);
        setErrorMessage('Unsupported file format. Please choose a PNG, JPG, JPEG, or WebP image.');
        processingRef.current = false;
        return;
      }

      const nextUrl = URL.createObjectURL(file);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return nextUrl;
      });
      setFileName(file.name);
      setStatus('loading');

      try {
        const outcome = await decodeQRCodesFromFile(file);
        if (outcome.results.length === 0) {
          setStatus('error');
          setErrorMessage(
            'No readable QR code was found in this image. Try a sharper, well-lit image without cropped corners.',
          );
        } else if (outcome.results.length === 1) {
          setStatus('idle');
          onDecoded(outcome.results[0], 'image');
        } else {
          setMultipleResults(outcome.results.map((r) => parseQRContent(r)));
          setStatus('multiple');
        }
      } catch (err) {
        setStatus('error');
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Unable to decode this image. Please try another file.',
        );
      } finally {
        processingRef.current = false;
      }
    },
    [onDecoded],
  );

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void handleFile(file);
  };

  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-[#F5F8FF] dark:bg-[#080E1D]">
      {/* Top App Bar */}
      <header className="shrink-0 h-14 px-3 flex items-center justify-between border-b border-slate-200/70 dark:border-slate-800/70 bg-white/80 dark:bg-[#0D1629]/80 backdrop-blur-md">
        <button
          type="button"
          onClick={onBack}
          aria-label="Go back"
          className="w-10 h-10 rounded-xl flex items-center justify-center text-[#0B1528] dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-[16px] font-bold text-[#0B1528] dark:text-white truncate">Upload QR Image</h1>
        <button
          type="button"
          onClick={() => onNavigate('batch')}
          aria-label="Open Batch Scan"
          title="Batch scan multiple images"
          className="w-10 h-10 rounded-xl flex items-center justify-center text-[#1769FF] dark:text-[#3985FF] hover:bg-[#1769FF]/10 transition-colors"
        >
          <Layers className="w-5 h-5" />
        </button>
      </header>

      <main className="flex-1 min-h-0 overflow-y-auto app-scroll p-5 space-y-4 animate-screen-enter">
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
          onChange={onInputChange}
          className="sr-only"
          aria-label="Select QR code image"
        />

        {/* Dropzone / Preview */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={onDrop}
          className={`relative rounded-[24px] p-6 border-2 border-dashed transition-colors ${
            isDragging
              ? 'border-[#1769FF] bg-[#1769FF]/10'
              : 'border-[#3985FF]/45 dark:border-[#3985FF]/40 bg-white dark:bg-[#111B30]'
          }`}
        >
          {previewUrl ? (
            <div className="flex flex-col items-center">
              <div className="w-full max-h-[210px] rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-900 flex items-center justify-center border border-slate-200 dark:border-slate-800">
                <img
                  src={previewUrl}
                  alt="Selected QR code preview"
                  className="max-h-[210px] w-auto object-contain"
                />
              </div>
              {fileName && (
                <p className="mt-2.5 text-xs font-medium text-slate-500 dark:text-slate-400 truncate max-w-full">
                  {fileName}
                </p>
              )}

              {status === 'loading' && (
                <div className="mt-3 flex items-center gap-2 text-sm font-semibold text-[#1769FF] dark:text-[#3985FF]">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Analyzing image locally…</span>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="w-full py-6 flex flex-col items-center text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1769FF] rounded-2xl"
            >
              <div className="w-16 h-16 rounded-2xl bg-[#1769FF]/10 dark:bg-[#3985FF]/15 text-[#1769FF] dark:text-[#5B9BFF] flex items-center justify-center mb-3.5">
                <ImagePlus className="w-8 h-8" strokeWidth={1.9} />
              </div>
              <p className="text-[16px] font-bold text-[#0B1528] dark:text-white">
                Choose an Image
              </p>
              <p className="mt-1 text-[13px] text-slate-500 dark:text-slate-400 max-w-[230px]">
                Drop a QR photo here or pick one directly from your device.
              </p>
            </button>
          )}
        </div>

        {/* Multiple QR codes selector */}
        {status === 'multiple' && multipleResults.length > 1 && (
          <section className="rounded-2xl p-4 bg-white dark:bg-[#111B30] border border-[#16C784]/40 space-y-2.5">
            <p className="text-sm font-bold text-[#0B1528] dark:text-white">
              {multipleResults.length} QR codes found in this image
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select any result below to inspect its full details.
            </p>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {multipleResults.map((parsed, idx) => (
                <button
                  key={`${parsed.raw}-${idx}`}
                  type="button"
                  onClick={() => onDecoded(parsed.raw, 'image')}
                  className="w-full min-h-[56px] py-2.5 flex items-center gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 rounded-xl px-1.5 transition-colors"
                >
                  <ContentTypeIcon type={parsed.type} size="sm" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-[#0B1528] dark:text-white truncate">{parsed.title}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{parsed.typeLabel}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Error card */}
        {status === 'error' && (
          <div
            role="alert"
            className="rounded-2xl p-4 bg-[#F04452]/10 border border-[#F04452]/25 flex items-start gap-3"
          >
            <AlertCircle className="w-5 h-5 text-[#F04452] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#C92937] dark:text-[#FF7A85]">Could not decode QR code</p>
              <p className="text-xs leading-relaxed text-[#8E2530] dark:text-rose-200 mt-1">{errorMessage}</p>
            </div>
          </div>
        )}

        {/* Primary Action Buttons */}
        <div className="space-y-2.5">
          <button
            type="button"
            disabled={status === 'loading'}
            onClick={() => inputRef.current?.click()}
            className="w-full min-h-[50px] rounded-2xl bg-[#1769FF] hover:bg-[#0F4EC9] disabled:opacity-60 text-white text-[14.5px] font-bold flex items-center justify-center gap-2 shadow-[0_8px_20px_-8px_rgba(23,105,255,0.6)] active:scale-[0.99] transition-all"
          >
            {previewUrl ? <RotateCcw className="w-4 h-4" /> : <ImagePlus className="w-[18px] h-[18px]" />}
            <span>{previewUrl ? 'Choose Another Image' : 'Browse Gallery'}</span>
          </button>

          {previewUrl && status !== 'loading' && (
            <button
              type="button"
              onClick={resetPicker}
              className="w-full min-h-[44px] rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
            >
              Clear Preview
            </button>
          )}
        </div>

        {/* Batch Scan Shortcut */}
        <button
          type="button"
          onClick={() => onNavigate('batch')}
          className="w-full rounded-2xl px-4 py-3.5 bg-white dark:bg-[#111B30] border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3 hover:border-[#1769FF]/40 transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/14 text-cyan-700 dark:text-cyan-400 flex items-center justify-center shrink-0">
              <Layers className="w-[18px] h-[18px]" />
            </div>
            <div className="text-left min-w-0">
              <p className="text-sm font-bold text-[#0B1528] dark:text-white truncate">Scan Multiple Images</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">Process a batch queue sequentially</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>

        {/* Supported Formats & Privacy Card */}
        <div className="rounded-2xl p-3.5 bg-[#16C784]/10 border border-[#16C784]/25 flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-[#12A36C] dark:text-[#16C784] shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-[#0B1528] dark:text-white">Supported Formats</p>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
              PNG, JPG, JPEG, and WebP · Decoded locally on your device. Images are never uploaded to any server.
            </p>
          </div>
        </div>

        {/* Helpful Tip */}
        <div className="rounded-2xl p-3.5 bg-amber-500/10 border border-amber-500/25 flex items-start gap-3">
          <Lightbulb className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-[#0B1528] dark:text-white">For best accuracy</p>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
              Make sure all three corner squares of the QR code are visible, evenly lit, and free of heavy glare.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};
