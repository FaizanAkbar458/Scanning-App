import React, { useEffect, useState } from 'react';
import { Wifi, Signal, Battery } from 'lucide-react';

interface PhoneFrameProps {
  children: React.ReactNode;
  darkStatusContent?: boolean;
}

export const PhoneFrame: React.FC<PhoneFrameProps> = ({ children, darkStatusContent = false }) => {
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: false }),
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setClock(new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: false }));
    }, 30_000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="min-h-[100dvh] w-full flex items-center justify-center sm:p-5 md:p-7 bg-[#F5F8FF] dark:bg-[#080E1D] sm:bg-[#E7EEF9] sm:dark:bg-[#050A14] relative overflow-x-hidden">
      {/* Calm ambient lighting strictly behind desktop phone stage */}
      <div
        aria-hidden="true"
        className="hidden sm:block pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(23,105,255,0.12),transparent_48%),radial-gradient(circle_at_75%_80%,rgba(57,133,255,0.10),transparent_45%)] dark:bg-[radial-gradient(circle_at_28%_18%,rgba(23,105,255,0.22),transparent_48%),radial-gradient(circle_at_76%_82%,rgba(15,78,201,0.18),transparent_45%)]"
      />

      {/* Smartphone Frame on tablet/desktop, full edge-to-edge on mobile */}
      <div
        className={[
          'relative w-full h-[100dvh] flex flex-col overflow-hidden',
          'bg-[#F5F8FF] dark:bg-[#080E1D] text-[#0B1528] dark:text-[#F1F5FE]',
          'sm:w-[396px] sm:h-[min(840px,calc(100dvh-2.5rem))] sm:rounded-[48px]',
          'sm:border-[10px] sm:border-[#121926] sm:dark:border-[#1C263B]',
          'sm:shadow-[0_32px_80px_-16px_rgba(8,14,29,0.42),0_0_0_1px_rgba(255,255,255,0.08)]',
        ].join(' ')}
      >
        {/* Subtle side hardware buttons (desktop visual realism) */}
        <span
          aria-hidden="true"
          className="hidden sm:block absolute -left-[13px] top-[128px] w-[3px] h-[34px] rounded-l bg-[#243046]"
        />
        <span
          aria-hidden="true"
          className="hidden sm:block absolute -left-[13px] top-[178px] w-[3px] h-[52px] rounded-l bg-[#243046]"
        />
        <span
          aria-hidden="true"
          className="hidden sm:block absolute -right-[13px] top-[168px] w-[3px] h-[68px] rounded-r bg-[#243046]"
        />

        {/* Realistic Smartphone Status Bar (shown inside frame on tablet/desktop) */}
        <div
          className={`hidden sm:flex items-center justify-between px-7 pt-3 pb-2 shrink-0 select-none z-40 transition-colors duration-200 ${
            darkStatusContent
              ? 'bg-[#080E1D] text-white'
              : 'bg-[#F5F8FF] dark:bg-[#080E1D] text-[#0B1528] dark:text-white'
          }`}
        >
          <span className="text-[13px] font-semibold tabular-nums tracking-tight w-12">{clock}</span>
          {/* Dynamic notch island */}
          <div className="w-[96px] h-[24px] rounded-full bg-[#0A0F1A] flex items-center justify-end pr-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#192338] border border-[#2B3A57]" />
          </div>
          <div className="flex items-center gap-1.5 w-12 justify-end">
            <Signal className="w-3.5 h-3.5" strokeWidth={2.2} />
            <Wifi className="w-3.5 h-3.5" strokeWidth={2.2} />
            <Battery className="w-4 h-4" strokeWidth={2.2} />
          </div>
        </div>

        {/* App Viewport Content */}
        <div className="flex-1 min-h-0 flex flex-col relative overflow-hidden pt-safe">
          {children}
        </div>

        {/* Bottom Home Indicator Bar inside frame (desktop/tablet) */}
        <div
          className={`hidden sm:flex items-center justify-center pt-1 pb-2 shrink-0 select-none ${
            darkStatusContent
              ? 'bg-[#080E1D]'
              : 'bg-white dark:bg-[#0D1629]'
          }`}
        >
          <span
            className={`w-[120px] h-[4px] rounded-full ${
              darkStatusContent ? 'bg-white/25' : 'bg-slate-900/20 dark:bg-white/25'
            }`}
          />
        </div>
      </div>
    </div>
  );
};
