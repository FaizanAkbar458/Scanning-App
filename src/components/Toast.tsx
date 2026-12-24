import React from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'success' | 'info' | 'error';
}

interface ToastProps {
  toast: ToastMessage | null;
}

export const Toast: React.FC<ToastProps> = ({ toast }) => {
  if (!toast) return null;

  const isError = toast.tone === 'error';

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none absolute top-3 left-4 right-4 z-50 flex justify-center animate-screen-enter"
    >
      <div
        className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl shadow-lg text-xs font-semibold max-w-[340px] ${
          isError
            ? 'bg-[#F04452] text-white'
            : 'bg-[#0B1528] dark:bg-white text-white dark:text-[#0B1528]'
        }`}
      >
        {isError ? (
          <AlertCircle className="w-4 h-4 shrink-0" />
        ) : (
          <CheckCircle2 className="w-4 h-4 shrink-0 text-[#16C784]" />
        )}
        <span className="truncate">{toast.text}</span>
      </div>
    </div>
  );
};
