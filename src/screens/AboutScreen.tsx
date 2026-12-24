import React from 'react';
import { ArrowLeft, CheckCircle2, ShieldCheck } from 'lucide-react';
import { APP_VERSION } from '../types/qr';
import { BrandLogo } from '../components/BrandLogo';

interface AboutScreenProps {
  onBack: () => void;
}

const FEATURES = [
  'Live camera scanning with front and rear camera switching',
  'Local QR decoding for PNG, JPG, JPEG, and WebP images',
  'Batch queue scanning for multiple images at once',
  'Built-in QR Generator for URL, text, Wi-Fi, and contacts',
  'Safe URL inspection blocking dangerous schemes',
  'Persistent local scan history with search and filters',
];

export const AboutScreen: React.FC<AboutScreenProps> = ({ onBack }) => {
  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-[#080E1D] text-white">
      {/* Header */}
      <header className="shrink-0 h-14 px-3 flex items-center justify-between border-b border-white/10">
        <button
          type="button"
          onClick={onBack}
          aria-label="Go back"
          className="w-10 h-10 rounded-xl flex items-center justify-center text-white hover:bg-white/10 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-[16px] font-bold">About App</h1>
        <span className="w-10" />
      </header>

      <main className="flex-1 min-h-0 overflow-y-auto app-scroll p-6 flex flex-col items-center text-center animate-screen-enter">
        <BrandLogo size={76} className="rounded-2xl shadow-[0_12px_36px_-8px_rgba(23,105,255,0.65)] mt-2" />
        <h2 className="mt-4 text-[22px] font-extrabold tracking-tight">QR Scanner Pro</h2>
        <p className="mt-1 text-xs font-semibold text-[#5B9BFF] tracking-wide">
          Scan · Decode · Create
        </p>
        <p className="mt-3 text-[13px] leading-relaxed text-slate-300 max-w-[280px]">
          A fast, privacy-focused QR utility built for everyday web and mobile use — no account required and no image uploads.
        </p>

        {/* Feature Checklist */}
        <ul className="mt-6 w-full space-y-2.5 text-left">
          {FEATURES.map((feat) => (
            <li key={feat} className="flex items-start gap-2.5 text-[13px] text-slate-200 leading-snug">
              <CheckCircle2 className="w-4 h-4 text-[#16C784] shrink-0 mt-0.5" />
              <span>{feat}</span>
            </li>
          ))}
        </ul>

        {/* Privacy Card */}
        <div className="mt-6 w-full rounded-2xl p-4 bg-[#111B30] border border-white/10 text-left flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#16C784] shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed text-slate-300">
            <p className="font-bold text-white mb-0.5">Privacy by Architecture</p>
            <p>
              All scanning and QR generation happens locally on your device. Support contact placeholder: <span className="font-mono text-slate-200">support@your-domain.example</span>
            </p>
          </div>
        </div>

        {/* Version Footer */}
        <div className="mt-auto pt-6 w-full">
          <div className="rounded-2xl py-3.5 px-4 bg-[#111B30] border border-white/10">
            <p className="text-xs font-bold text-white tabular-nums">Version {APP_VERSION}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">© 2026 QR Scanner Pro</p>
          </div>
        </div>
      </main>
    </div>
  );
};
