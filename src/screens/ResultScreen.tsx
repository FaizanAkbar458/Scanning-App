import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  ShieldAlert,
  AlertTriangle,
  Copy,
  Share2,
  Download,
  ExternalLink,
  Mail,
  Phone,
  MapPin,
  Eye,
  EyeOff,
  Home,
  ScanLine,
  ShieldCheck,
  UserPlus,
  MessageSquare,
} from 'lucide-react';
import type { ScanRecord } from '../types/qr';
import { ContentTypeIcon } from '../components/ContentTypeIcon';
import { buildVCardString } from '../utils/qrParser';
import { downloadTextFile } from '../utils/storage';

interface ResultScreenProps {
  record: ScanRecord;
  onBack: () => void;
  onScanAgain: () => void;
  onHome: () => void;
  onCopy: (text: string, label?: string) => void;
  onShare: (title: string, text: string) => void;
  onNotify: (msg: string) => void;
}

export const ResultScreen: React.FC<ResultScreenProps> = ({
  record,
  onBack,
  onScanAgain,
  onHome,
  onCopy,
  onShare,
  onNotify,
}) => {
  const { parsed } = record;
  const [showWifiPass, setShowWifiPass] = useState(false);

  const isBlocked = parsed.type === 'unsafe_url' || parsed.urlSecurity?.level === 'blocked';
  const isCaution = parsed.urlSecurity?.level === 'caution';
  const dateLabel = new Date(record.timestamp).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  const handleDownload = () => {
    if (parsed.type === 'contact' && parsed.contact) {
      const vcf = buildVCardString(parsed.contact);
      downloadTextFile(`${parsed.contact.fullName || 'contact'}.vcf`, vcf, 'text/vcard;charset=utf-8');
      onNotify('Contact card (.vcf) downloaded');
      return;
    }
    const contentToSave =
      parsed.type === 'wifi' && parsed.wifi?.passwordRedacted
        ? `Network: ${parsed.wifi.ssid}\nSecurity: ${parsed.wifi.security}\nPassword: [Not saved in history for privacy]`
        : parsed.raw;
    downloadTextFile(`qr-scan-${record.id.slice(0, 8)}.txt`, contentToSave);
    onNotify('Result saved as text file');
  };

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
        <h1 className="text-[16px] font-bold text-[#0B1528] dark:text-white">Scan Result</h1>
        <button
          type="button"
          onClick={() => onShare(parsed.typeLabel, parsed.raw)}
          aria-label="Share scan result"
          className="w-10 h-10 rounded-xl flex items-center justify-center text-[#1769FF] dark:text-[#3985FF] hover:bg-[#1769FF]/10"
        >
          <Share2 className="w-5 h-5" />
        </button>
      </header>

      <main className="flex-1 min-h-0 overflow-y-auto app-scroll p-5 space-y-4 animate-screen-enter">
        {/* Status Indicator */}
        <section className="flex flex-col items-center text-center pt-1 pb-1">
          <div
            className={`w-16 h-16 rounded-full flex items-center justify-center shadow-sm ${
              isBlocked
                ? 'bg-[#F04452] text-white'
                : isCaution
                  ? 'bg-[#FFB020] text-slate-950'
                  : 'bg-[#16C784] text-white'
            }`}
          >
            {isBlocked ? (
              <ShieldAlert className="w-8 h-8" strokeWidth={2.3} />
            ) : isCaution ? (
              <AlertTriangle className="w-8 h-8" strokeWidth={2.3} />
            ) : (
              <Check className="w-9 h-9" strokeWidth={2.7} />
            )}
          </div>
          <h2 className="mt-3 text-[20px] font-extrabold tracking-tight text-[#0B1528] dark:text-white">
            {isBlocked ? 'Unsafe Link Blocked' : isCaution ? 'Review Before Opening' : 'Scan Successful'}
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {record.source === 'camera' ? 'Camera Scan' : 'Uploaded Image'} · {dateLabel}
          </p>
        </section>

        {/* Smart Content Card */}
        <section className="rounded-[22px] p-4 bg-white dark:bg-[#111B30] border border-slate-200/80 dark:border-slate-800 space-y-3">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100 dark:border-slate-800/80">
            <ContentTypeIcon type={parsed.type} size="sm" />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Detected Content Type
              </p>
              <p className="text-sm font-bold text-[#0B1528] dark:text-white truncate">{parsed.typeLabel}</p>
            </div>
          </div>

          {/* URL or Unsafe URL */}
          {(parsed.type === 'url' || parsed.type === 'unsafe_url') && (
            <div className="space-y-2.5">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Destination Domain</p>
                <p className="text-[15px] font-bold text-[#0B1528] dark:text-white break-all mt-0.5">
                  {parsed.urlSecurity?.domain || parsed.title}
                </p>
              </div>
              <div className="rounded-xl p-3 bg-slate-50 dark:bg-[#0B1324] border border-slate-200/70 dark:border-slate-800 max-h-[120px] overflow-y-auto app-scroll">
                <p className="font-mono text-xs text-slate-700 dark:text-slate-200 break-all leading-relaxed">
                  {parsed.raw}
                </p>
              </div>
            </div>
          )}

          {/* Wi-Fi */}
          {parsed.type === 'wifi' && parsed.wifi && (
            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400 text-xs">Network Name</span>
                <span className="font-bold text-[#0B1528] dark:text-white truncate">{parsed.wifi.ssid}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400 text-xs">Security</span>
                <span className="font-semibold text-[#0B1528] dark:text-white">{parsed.wifi.security}</span>
              </div>
              {parsed.wifi.hidden && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400 text-xs">Visibility</span>
                  <span className="font-semibold text-[#0B1528] dark:text-white">Hidden Network</span>
                </div>
              )}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">Password</p>
                {parsed.wifi.passwordRedacted ? (
                  <p className="text-xs italic text-slate-500 dark:text-slate-400">
                    Not saved in history for your privacy. Rescan the Wi-Fi QR code to view it.
                  </p>
                ) : parsed.wifi.password ? (
                  <div className="flex items-center gap-2 rounded-xl px-3 py-2 bg-slate-50 dark:bg-[#0B1324] border border-slate-200 dark:border-slate-800">
                    <span className="flex-1 font-mono text-sm text-[#0B1528] dark:text-white truncate">
                      {showWifiPass ? parsed.wifi.password : '••••••••••••'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowWifiPass((s) => !s)}
                      aria-label={showWifiPass ? 'Hide password' : 'Reveal password'}
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                    >
                      {showWifiPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => onCopy(parsed.wifi!.password, 'Wi-Fi password copied')}
                      aria-label="Copy password"
                      className="p-1.5 rounded-lg text-[#1769FF] dark:text-[#3985FF] hover:bg-[#1769FF]/10"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">Open network (no password required)</p>
                )}
              </div>
            </div>
          )}

          {/* Contact */}
          {parsed.type === 'contact' && parsed.contact && (
            <div className="space-y-2 text-sm">
              <p className="text-base font-bold text-[#0B1528] dark:text-white">{parsed.contact.fullName}</p>
              {(parsed.contact.title || parsed.contact.organization) && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {[parsed.contact.title, parsed.contact.organization].filter(Boolean).join(' · ')}
                </p>
              )}
              {parsed.contact.phones.map((p) => (
                <div key={p} className="flex items-center justify-between text-xs py-1">
                  <span className="font-mono text-[#0B1528] dark:text-slate-200">{p}</span>
                  <a
                    href={`tel:${p.replace(/[^0-9+*#]/g, '')}`}
                    className="font-semibold text-[#1769FF] dark:text-[#3985FF] hover:underline"
                  >
                    Call
                  </a>
                </div>
              ))}
              {parsed.contact.emails.map((em) => (
                <div key={em} className="flex items-center justify-between text-xs py-1">
                  <span className="truncate pr-2 text-[#0B1528] dark:text-slate-200">{em}</span>
                  <a
                    href={`mailto:${encodeURIComponent(em)}`}
                    className="font-semibold text-[#1769FF] dark:text-[#3985FF] hover:underline shrink-0"
                  >
                    Email
                  </a>
                </div>
              ))}
              {parsed.contact.address && (
                <p className="text-xs text-slate-600 dark:text-slate-300 pt-1">{parsed.contact.address}</p>
              )}
              {parsed.contact.note && (
                <p className="text-xs text-slate-500 dark:text-slate-400 pt-1 whitespace-pre-wrap">
                  {parsed.contact.note}
                </p>
              )}
            </div>
          )}

          {/* Email */}
          {parsed.type === 'email' && parsed.email && (
            <div className="space-y-1.5">
              <p className="text-[15px] font-bold text-[#0B1528] dark:text-white break-all">
                {parsed.email.address}
              </p>
              {parsed.email.subject && (
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  <strong>Subject:</strong> {parsed.email.subject}
                </p>
              )}
              {parsed.email.body && (
                <p className="text-xs text-slate-500 dark:text-slate-400 whitespace-pre-wrap pt-1">
                  {parsed.email.body}
                </p>
              )}
            </div>
          )}

          {/* Phone */}
          {parsed.type === 'phone' && parsed.phone && (
            <p className="font-mono text-lg font-bold text-[#0B1528] dark:text-white">{parsed.phone}</p>
          )}

          {/* Location */}
          {parsed.type === 'location' && parsed.location && (
            <div className="space-y-1">
              <p className="text-[15px] font-bold text-[#0B1528] dark:text-white">
                {parsed.location.label}
              </p>
              {parsed.location.latitude !== undefined && parsed.location.longitude !== undefined && (
                <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  {parsed.location.latitude.toFixed(6)}, {parsed.location.longitude.toFixed(6)}
                </p>
              )}
            </div>
          )}

          {/* SMS */}
          {parsed.type === 'sms' && parsed.sms && (
            <div className="space-y-1">
              <p className="font-mono text-sm font-bold text-[#0B1528] dark:text-white">{parsed.sms.phone}</p>
              {parsed.sms.message && (
                <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-wrap">
                  {parsed.sms.message}
                </p>
              )}
            </div>
          )}

          {/* Calendar */}
          {parsed.type === 'calendar' && parsed.calendar && (
            <div className="space-y-1.5 text-xs">
              <p className="text-sm font-bold text-[#0B1528] dark:text-white">{parsed.calendar.title}</p>
              {parsed.calendar.start && (
                <p className="text-slate-600 dark:text-slate-300">Starts: {parsed.calendar.start}</p>
              )}
              {parsed.calendar.location && (
                <p className="text-slate-600 dark:text-slate-300">Location: {parsed.calendar.location}</p>
              )}
              {parsed.calendar.description && (
                <p className="text-slate-500 dark:text-slate-400 whitespace-pre-wrap pt-1">
                  {parsed.calendar.description}
                </p>
              )}
            </div>
          )}

          {/* Plain Text & App Links */}
          {(parsed.type === 'text' || parsed.type === 'app_link') && (
            <div className="rounded-xl p-3 bg-slate-50 dark:bg-[#0B1324] border border-slate-200/70 dark:border-slate-800 max-h-[200px] overflow-y-auto app-scroll">
              <p className="text-sm text-[#0B1528] dark:text-slate-100 whitespace-pre-wrap break-words leading-relaxed">
                {parsed.raw}
              </p>
            </div>
          )}
        </section>

        {/* Primary Contextual Action */}
        {parsed.safeActionHref && !isBlocked && (
          <a
            href={parsed.safeActionHref}
            target={parsed.type === 'url' || parsed.type === 'location' ? '_blank' : undefined}
            rel={parsed.type === 'url' || parsed.type === 'location' ? 'noopener noreferrer' : undefined}
            className="w-full min-h-[50px] rounded-2xl bg-[#1769FF] hover:bg-[#0F4EC9] text-white text-[14.5px] font-bold flex items-center justify-center gap-2 shadow-[0_8px_20px_-8px_rgba(23,105,255,0.6)] active:scale-[0.99] transition-all"
          >
            {parsed.type === 'email' ? (
              <Mail className="w-4 h-4" />
            ) : parsed.type === 'phone' ? (
              <Phone className="w-4 h-4" />
            ) : parsed.type === 'location' ? (
              <MapPin className="w-4 h-4" />
            ) : parsed.type === 'sms' ? (
              <MessageSquare className="w-4 h-4" />
            ) : (
              <ExternalLink className="w-4 h-4" />
            )}
            <span>{parsed.safeActionLabel}</span>
          </a>
        )}

        {parsed.type === 'contact' && parsed.contact && (
          <button
            type="button"
            onClick={handleDownload}
            className="w-full min-h-[50px] rounded-2xl bg-[#1769FF] hover:bg-[#0F4EC9] text-white text-[14.5px] font-bold flex items-center justify-center gap-2 shadow-[0_8px_20px_-8px_rgba(23,105,255,0.6)]"
          >
            <UserPlus className="w-4 h-4" />
            <span>Export Contact (.vcf)</span>
          </button>
        )}

        {/* Secondary Action Tiles */}
        <div className="grid grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() =>
              onCopy(
                parsed.type === 'wifi' && parsed.wifi && !parsed.wifi.passwordRedacted
                  ? parsed.wifi.password || parsed.wifi.ssid
                  : parsed.raw,
                'Copied to clipboard',
              )
            }
            className="min-h-[62px] rounded-2xl bg-white dark:bg-[#111B30] border border-slate-200/80 dark:border-slate-800 flex flex-col items-center justify-center gap-1 hover:bg-slate-50 dark:hover:bg-[#17233D] transition-colors"
          >
            <Copy className="w-[18px] h-[18px] text-[#1769FF] dark:text-[#3985FF]" />
            <span className="text-xs font-semibold text-[#0B1528] dark:text-white">Copy</span>
          </button>
          <button
            type="button"
            onClick={() => onShare(parsed.typeLabel, parsed.raw)}
            className="min-h-[62px] rounded-2xl bg-white dark:bg-[#111B30] border border-slate-200/80 dark:border-slate-800 flex flex-col items-center justify-center gap-1 hover:bg-slate-50 dark:hover:bg-[#17233D] transition-colors"
          >
            <Share2 className="w-[18px] h-[18px] text-[#1769FF] dark:text-[#3985FF]" />
            <span className="text-xs font-semibold text-[#0B1528] dark:text-white">Share</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="min-h-[62px] rounded-2xl bg-white dark:bg-[#111B30] border border-slate-200/80 dark:border-slate-800 flex flex-col items-center justify-center gap-1 hover:bg-slate-50 dark:hover:bg-[#17233D] transition-colors"
          >
            <Download className="w-[18px] h-[18px] text-[#1769FF] dark:text-[#3985FF]" />
            <span className="text-xs font-semibold text-[#0B1528] dark:text-white">Save</span>
          </button>
        </div>

        {/* URL Security Inspection Card */}
        {parsed.urlSecurity && (
          <section
            className={`rounded-2xl p-3.5 border flex items-start gap-3 ${
              parsed.urlSecurity.level === 'blocked'
                ? 'bg-[#F04452]/10 border-[#F04452]/30'
                : parsed.urlSecurity.level === 'caution'
                  ? 'bg-amber-500/12 border-amber-500/30'
                  : 'bg-[#16C784]/10 border-[#16C784]/25'
            }`}
          >
            {parsed.urlSecurity.level === 'blocked' ? (
              <ShieldAlert className="w-5 h-5 text-[#F04452] shrink-0 mt-0.5" />
            ) : parsed.urlSecurity.level === 'caution' ? (
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            ) : (
              <ShieldCheck className="w-5 h-5 text-[#12A36C] dark:text-[#16C784] shrink-0 mt-0.5" />
            )}
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#0B1528] dark:text-white">
                {parsed.urlSecurity.level === 'blocked'
                  ? 'Security Protection Active'
                  : parsed.urlSecurity.level === 'caution'
                    ? 'URL Security Notice'
                    : 'HTTPS Format Verified'}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                {parsed.urlSecurity.summary}
              </p>
              {parsed.urlSecurity.warnings.length > 1 && (
                <ul className="mt-1.5 space-y-1 text-xs text-slate-600 dark:text-slate-300 list-disc list-inside">
                  {parsed.urlSecurity.warnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )}

        {/* Wi-Fi Privacy Note */}
        {parsed.type === 'wifi' && !parsed.wifi?.passwordRedacted && (
          <p className="text-[11.5px] text-center text-slate-500 dark:text-slate-400 px-2">
            Privacy protection: Wi-Fi passwords are not saved to local history unless you opt in under Settings.
          </p>
        )}

        {/* Bottom Navigation Shortcuts */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onScanAgain}
            className="min-h-[46px] rounded-xl bg-white dark:bg-[#111B30] border border-slate-200 dark:border-slate-800 text-xs font-bold text-[#0B1528] dark:text-white flex items-center justify-center gap-1.5 hover:bg-slate-50 dark:hover:bg-[#17233D]"
          >
            <ScanLine className="w-4 h-4 text-[#1769FF] dark:text-[#3985FF]" />
            <span>Scan Again</span>
          </button>
          <button
            type="button"
            onClick={onHome}
            className="min-h-[46px] rounded-xl bg-white dark:bg-[#111B30] border border-slate-200 dark:border-slate-800 text-xs font-bold text-[#0B1528] dark:text-white flex items-center justify-center gap-1.5 hover:bg-slate-50 dark:hover:bg-[#17233D]"
          >
            <Home className="w-4 h-4 text-slate-500" />
            <span>Return Home</span>
          </button>
        </div>
      </main>
    </div>
  );
};
