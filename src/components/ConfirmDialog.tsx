import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
      className="absolute inset-0 z-50 flex items-center justify-center p-5 bg-slate-950/60 backdrop-blur-[2px]"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-[330px] rounded-3xl bg-white dark:bg-[#111B30] border border-slate-200 dark:border-slate-700/80 p-5 shadow-2xl animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {destructive && (
          <div className="w-11 h-11 rounded-2xl bg-[#F04452]/14 text-[#F04452] flex items-center justify-center mb-3">
            <AlertTriangle className="w-5 h-5" />
          </div>
        )}
        <h3 id="confirm-title" className="text-base font-bold text-[#0B1528] dark:text-white">
          {title}
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {description}
        </p>
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[44px] rounded-xl text-white text-sm font-semibold transition-colors ${
              destructive
                ? 'bg-[#F04452] hover:bg-[#D93442]'
                : 'bg-[#1769FF] hover:bg-[#0F4EC9]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
