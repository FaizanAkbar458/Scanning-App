import React, { useState } from 'react';
import { ArrowLeft, Crown, CheckCircle2, Info, X } from 'lucide-react';
import { PLANNED_PREMIUM_FEATURES } from '../services/entitlements';

interface PremiumScreenProps {
  onBack: () => void;
}

export const PremiumScreen: React.FC<PremiumScreenProps> = ({ onBack }) => {
  const [showBillingInfo, setShowBillingInfo] = useState(false);

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-[#080E1D] text-white relative">
      {/* Decorative brushed-gold light sweep */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-16 w-[280px] h-[280px] rounded-full bg-amber-400/18 blur-[64px] animate-gold-drift"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-16 w-[260px] h-[260px] rounded-full bg-amber-500/14 blur-[64px]"
      />

      {/* Header */}
      <header className="shrink-0 h-14 px-3 flex items-center justify-between relative z-10">
        <button
          type="button"
          onClick={onBack}
          aria-label="Go back"
          className="w-10 h-10 rounded-xl flex items-center justify-center text-white hover:bg-white/10 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="text-xs font-semibold text-amber-300/90">Optional Upgrade Roadmap</span>
        <span className="w-10" />
      </header>

      <main className="flex-1 min-h-0 overflow-y-auto app-scroll px-6 pb-8 flex flex-col items-center text-center relative z-10 animate-screen-enter">
        <div className="mt-4 w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 flex items-center justify-center shadow-[0_14px_32px_-10px_rgba(245,197,66,0.55)]">
          <Crown className="w-8 h-8" strokeWidth={2.2} />
        </div>

        <h1 className="mt-4 text-[26px] font-extrabold tracking-tight text-amber-300">
          QR Scanner Pro+
        </h1>
        <p className="mt-1 text-[13px] text-slate-300 max-w-[260px]">
          Planned power-user tools for a future release. Every core scanner &amp; generator tool stays free today.
        </p>

        <ul className="mt-7 w-full space-y-3 text-left">
          {PLANNED_PREMIUM_FEATURES.map((feat) => (
            <li
              key={feat.id}
              className="rounded-2xl p-3.5 bg-[#111B30]/85 border border-amber-400/20 flex items-start gap-3"
            >
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-white leading-tight">{feat.title}</p>
                <p className="text-xs text-slate-400 mt-0.5 leading-snug">{feat.description}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-6 w-full space-y-3">
          <button
            type="button"
            onClick={() => setShowBillingInfo(true)}
            className="w-full min-h-[50px] rounded-2xl bg-gradient-to-r from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 text-sm font-extrabold flex items-center justify-center gap-2 shadow-[0_10px_24px_-8px_rgba(245,197,66,0.55)] active:scale-[0.99] transition-all"
          >
            <Crown className="w-4 h-4" />
            <span>Billing Not Connected Yet</span>
          </button>

          <p className="text-[11.5px] leading-relaxed text-slate-400">
            Free version includes unlimited camera scans, image uploads, batch scanning, QR generation, and local history.
          </p>
        </div>
      </main>

      {showBillingInfo && (
        <div
          role="dialog"
          aria-modal="true"
          className="absolute inset-0 z-50 flex items-center justify-center p-5 bg-slate-950/75 backdrop-blur-sm"
          onClick={() => setShowBillingInfo(false)}
        >
          <div
            className="w-full max-w-[330px] rounded-3xl bg-[#111B30] border border-amber-400/30 p-5 text-left shadow-2xl animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 text-amber-300 font-bold text-sm">
                <Info className="w-4 h-4" />
                <span>Ready for Future Billing</span>
              </div>
              <button
                type="button"
                onClick={() => setShowBillingInfo(false)}
                aria-label="Close"
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs leading-relaxed text-slate-300">
              No payment processor is connected in this release, so you cannot be charged and no fake subscription will be activated. Entitlement checks are isolated in <code className="font-mono text-amber-200">src/services/entitlements.ts</code> for connecting Google Play Billing or Stripe later.
            </p>
            <button
              type="button"
              onClick={() => setShowBillingInfo(false)}
              className="mt-4 w-full min-h-[42px] rounded-xl bg-amber-400 text-slate-950 text-xs font-bold"
            >
              Understood
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
