import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Download,
  Share2,
  Link2,
  Type,
  Wifi,
  UserRound,
  AlertTriangle,
  Eye,
  EyeOff,
  FileCode2,
} from 'lucide-react';
import {
  buildGeneratorPayload,
  buildStyledQRSvg,
  canvasToPngBlob,
  getContrastRatioWarning,
  renderStyledQRToCanvas,
  type QRDotStyle,
  type QRErrorLevel,
  type QREyeStyle,
} from '../utils/qrGenerator';
import { downloadTextFile } from '../utils/storage';

interface GeneratorScreenProps {
  onBack: () => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

const COLOR_PRESETS = [
  { name: 'Classic', fg: '#0B1528', bg: '#FFFFFF' },
  { name: 'Cobalt', fg: '#1769FF', bg: '#FFFFFF' },
  { name: 'Forest', fg: '#0D6E52', bg: '#F4FBF8' },
  { name: 'Indigo', fg: '#2C2A72', bg: '#F6F6FF' },
  { name: 'Noir', fg: '#FFFFFF', bg: '#080E1D' },
];

type Mode = 'url' | 'text' | 'wifi' | 'contact';

const MODE_TABS: { id: Mode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'url', label: 'URL', icon: Link2 },
  { id: 'text', label: 'Text', icon: Type },
  { id: 'wifi', label: 'Wi-Fi', icon: Wifi },
  { id: 'contact', label: 'Contact', icon: UserRound },
];

export const GeneratorScreen: React.FC<GeneratorScreenProps> = ({ onBack, onNotify }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [mode, setMode] = useState<Mode>('url');
  const [url, setUrl] = useState('https://example.org');
  const [text, setText] = useState('');
  const [wifiSsid, setWifiSsid] = useState('');
  const [wifiPassword, setWifiPassword] = useState('');
  const [wifiSecurity, setWifiSecurity] = useState<'WPA' | 'WEP' | 'nopass' | 'SAE'>('WPA');
  const [wifiHidden, setWifiHidden] = useState(false);
  const [showWifiPass, setShowWifiPass] = useState(false);
  const [contactFirstName, setContactFirstName] = useState('');
  const [contactLastName, setContactLastName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactOrg, setContactOrg] = useState('');
  const [contactWebsite, setContactWebsite] = useState('');

  const [fgColor, setFgColor] = useState('#0B1528');
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [dotStyle, setDotStyle] = useState<QRDotStyle>('rounded');
  const [eyeStyle, setEyeStyle] = useState<QREyeStyle>('rounded');
  const [errorLevel, setErrorLevel] = useState<QRErrorLevel>('M');

  const { payload, error } = useMemo(
    () =>
      buildGeneratorPayload({
        mode,
        url,
        text,
        wifiSsid,
        wifiPassword,
        wifiSecurity,
        wifiHidden,
        contactFirstName,
        contactLastName,
        contactPhone,
        contactEmail,
        contactOrg,
        contactWebsite,
      }),
    [
      mode,
      url,
      text,
      wifiSsid,
      wifiPassword,
      wifiSecurity,
      wifiHidden,
      contactFirstName,
      contactLastName,
      contactPhone,
      contactEmail,
      contactOrg,
      contactWebsite,
    ],
  );

  const lowContrast = useMemo(() => getContrastRatioWarning(fgColor, bgColor), [fgColor, bgColor]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !payload) return;
    try {
      renderStyledQRToCanvas(canvas, payload, {
        fgColor,
        bgColor,
        dotStyle,
        eyeStyle,
        errorLevel,
        margin: 3,
        size: 640,
      });
    } catch {
      onNotify('Content is too long for this QR error level.', 'error');
    }
  }, [payload, fgColor, bgColor, dotStyle, eyeStyle, errorLevel, onNotify]);

  const handleDownloadPng = async () => {
    if (!payload || !canvasRef.current) return;
    const blob = await canvasToPngBlob(canvasRef.current);
    if (!blob) {
      onNotify('Could not export PNG image.', 'error');
      return;
    }
    const objUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objUrl;
    a.download = `qr-scanner-pro-${mode}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(objUrl), 1000);
    onNotify('PNG image downloaded');
  };

  const handleDownloadSvg = () => {
    if (!payload) return;
    try {
      const svg = buildStyledQRSvg(payload, {
        fgColor,
        bgColor,
        dotStyle,
        eyeStyle,
        errorLevel,
        margin: 3,
        size: 640,
      });
      downloadTextFile(`qr-scanner-pro-${mode}.svg`, svg, 'image/svg+xml;charset=utf-8');
      onNotify('SVG vector downloaded');
    } catch {
      onNotify('Could not export SVG image.', 'error');
    }
  };

  const handleShare = async () => {
    if (!payload || !canvasRef.current) return;
    try {
      const blob = await canvasToPngBlob(canvasRef.current);
      if (blob && typeof navigator.share === 'function') {
        const file = new File([blob], `qr-code-${mode}.png`, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: 'QR Code from QR Scanner Pro',
            text: mode === 'wifi' ? `Wi-Fi QR code for ${wifiSsid}` : payload.slice(0, 120),
            files: [file],
          });
          onNotify('QR image shared');
          return;
        }
        await navigator.share({
          title: 'QR Code content',
          text: payload,
        });
        onNotify('Content shared');
        return;
      }
      await handleDownloadPng();
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      await handleDownloadPng();
    }
  };

  const inputClass =
    'w-full min-h-[44px] rounded-xl px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-[#0B1324] border border-slate-200 dark:border-slate-700/80 text-[#0B1528] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1769FF]';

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
        <h1 className="text-[16px] font-bold text-[#0B1528] dark:text-white">QR Generator</h1>
        <button
          type="button"
          disabled={!payload}
          onClick={() => void handleShare()}
          aria-label="Share generated QR code"
          className="w-10 h-10 rounded-xl flex items-center justify-center text-[#1769FF] dark:text-[#3985FF] hover:bg-[#1769FF]/10 disabled:opacity-40"
        >
          <Share2 className="w-5 h-5" />
        </button>
      </header>

      <main className="flex-1 min-h-0 overflow-y-auto app-scroll p-4 space-y-4 animate-screen-enter">
        {/* Live Preview Card */}
        <section className="rounded-[24px] p-4 bg-white dark:bg-[#111B30] border border-slate-200/80 dark:border-slate-800 flex flex-col items-center">
          <div className="w-[200px] h-[200px] rounded-2xl overflow-hidden flex items-center justify-center border border-slate-200/80 dark:border-slate-700/80 bg-white shadow-inner">
            {payload ? (
              <canvas
                ref={canvasRef}
                className="w-full h-full object-contain"
                aria-label="Generated QR code preview"
              />
            ) : (
              <p className="px-4 text-center text-xs text-slate-400">
                {error || 'Enter content below to generate your QR code.'}
              </p>
            )}
          </div>

          {lowContrast && (
            <div className="mt-2.5 flex items-center gap-1.5 text-[11.5px] font-medium text-amber-700 dark:text-amber-400">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>Low contrast colors may be harder for some cameras to scan.</span>
            </div>
          )}

          {/* Export / Share Buttons */}
          <div className="mt-4 w-full grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={!payload}
              onClick={() => void handleDownloadPng()}
              className="min-h-[42px] rounded-xl bg-[#1769FF] hover:bg-[#0F4EC9] disabled:opacity-45 text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>PNG</span>
            </button>
            <button
              type="button"
              disabled={!payload}
              onClick={handleDownloadSvg}
              className="min-h-[42px] rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-45 text-[#0B1528] dark:text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <FileCode2 className="w-3.5 h-3.5" />
              <span>SVG</span>
            </button>
            <button
              type="button"
              disabled={!payload}
              onClick={() => void handleShare()}
              className="min-h-[42px] rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-45 text-[#0B1528] dark:text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share</span>
            </button>
          </div>
        </section>

        {/* Content Type Tabs */}
        <div
          role="tablist"
          aria-label="QR content type"
          className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-slate-200/70 dark:bg-[#111B30]"
        >
          {MODE_TABS.map(({ id, label, icon: Icon }) => {
            const active = mode === id;
            return (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setMode(id)}
                className={`min-h-[40px] rounded-xl flex items-center justify-center gap-1 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-white dark:bg-[#1C2A47] text-[#1769FF] dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Form Inputs */}
        <section className="rounded-[22px] p-4 bg-white dark:bg-[#111B30] border border-slate-200/80 dark:border-slate-800 space-y-3">
          {mode === 'url' && (
            <div>
              <label htmlFor="qr-url" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Website URL
              </label>
              <input
                id="qr-url"
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.org"
                className={inputClass}
              />
            </div>
          )}

          {mode === 'text' && (
            <div>
              <label htmlFor="qr-text" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Plain Text Message
              </label>
              <textarea
                id="qr-text"
                rows={3}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Type a note, coupon code, or message…"
                className={`${inputClass} resize-none`}
              />
              <p className="mt-1 text-[11px] text-slate-400 text-right tabular-nums">
                {text.length} / 1800
              </p>
            </div>
          )}

          {mode === 'wifi' && (
            <div className="space-y-3">
              <div>
                <label htmlFor="wifi-ssid" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Network Name (SSID)
                </label>
                <input
                  id="wifi-ssid"
                  type="text"
                  value={wifiSsid}
                  onChange={(e) => setWifiSsid(e.target.value)}
                  placeholder="Guest Network"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="wifi-sec" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Encryption
                </label>
                <select
                  id="wifi-sec"
                  value={wifiSecurity}
                  onChange={(e) => setWifiSecurity(e.target.value as 'WPA' | 'WEP' | 'nopass' | 'SAE')}
                  className={inputClass}
                >
                  <option value="WPA">WPA / WPA2</option>
                  <option value="SAE">WPA3 (SAE)</option>
                  <option value="WEP">WEP</option>
                  <option value="nopass">None (Open Network)</option>
                </select>
              </div>
              {wifiSecurity !== 'nopass' && (
                <div>
                  <label htmlFor="wifi-pass" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="wifi-pass"
                      type={showWifiPass ? 'text' : 'password'}
                      value={wifiPassword}
                      onChange={(e) => setWifiPassword(e.target.value)}
                      placeholder="Network password"
                      className={`${inputClass} pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowWifiPass((s) => !s)}
                      aria-label={showWifiPass ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                    >
                      {showWifiPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}
              <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer pt-0.5">
                <input
                  type="checkbox"
                  checked={wifiHidden}
                  onChange={(e) => setWifiHidden(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#1769FF]"
                />
                <span>Hidden network</span>
              </label>
            </div>
          )}

          {mode === 'contact' && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={contactFirstName}
                  onChange={(e) => setContactFirstName(e.target.value)}
                  placeholder="First name"
                  aria-label="First name"
                  className={inputClass}
                />
                <input
                  type="text"
                  value={contactLastName}
                  onChange={(e) => setContactLastName(e.target.value)}
                  placeholder="Last name"
                  aria-label="Last name"
                  className={inputClass}
                />
              </div>
              <input
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="Phone number"
                aria-label="Phone number"
                className={inputClass}
              />
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="Email address"
                aria-label="Email address"
                className={inputClass}
              />
              <input
                type="text"
                value={contactOrg}
                onChange={(e) => setContactOrg(e.target.value)}
                placeholder="Organization (optional)"
                aria-label="Organization"
                className={inputClass}
              />
              <input
                type="url"
                value={contactWebsite}
                onChange={(e) => setContactWebsite(e.target.value)}
                placeholder="Website URL (optional)"
                aria-label="Website URL"
                className={inputClass}
              />
            </div>
          )}

          {error && payload === '' && (
            <p className="text-xs text-[#F04452] font-medium">{error}</p>
          )}
        </section>

        {/* Customization Controls */}
        <section className="rounded-[22px] p-4 bg-white dark:bg-[#111B30] border border-slate-200/80 dark:border-slate-800 space-y-4">
          <h2 className="text-sm font-bold text-[#0B1528] dark:text-white">Customize Style</h2>

          {/* Color Presets */}
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">Color Presets</p>
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {COLOR_PRESETS.map((preset) => {
                const selected = fgColor === preset.fg && bgColor === preset.bg;
                return (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => {
                      setFgColor(preset.fg);
                      setBgColor(preset.bg);
                    }}
                    className={`shrink-0 px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-colors ${
                      selected
                        ? 'border-[#1769FF] bg-[#1769FF]/10 text-[#1769FF] dark:text-[#5B9BFF]'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-slate-300 dark:border-slate-600"
                      style={{ backgroundColor: preset.fg }}
                    />
                    <span>{preset.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Color Pickers */}
          <div className="grid grid-cols-2 gap-3">
            <label className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 bg-slate-50 dark:bg-[#0B1324] border border-slate-200 dark:border-slate-800 cursor-pointer">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Pattern</span>
              <input
                type="color"
                value={fgColor}
                onChange={(e) => setFgColor(e.target.value)}
                className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent"
              />
            </label>
            <label className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 bg-slate-50 dark:bg-[#0B1324] border border-slate-200 dark:border-slate-800 cursor-pointer">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Background</span>
              <input
                type="color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent"
              />
            </label>
          </div>

          {/* Module Shape */}
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">Pattern Style</p>
            <div className="grid grid-cols-3 gap-2">
              {(['square', 'rounded', 'dots'] as QRDotStyle[]).map((style) => (
                <button
                  key={style}
                  type="button"
                  onClick={() => setDotStyle(style)}
                  className={`min-h-[38px] rounded-xl text-xs font-semibold capitalize border transition-colors ${
                    dotStyle === style
                      ? 'border-[#1769FF] bg-[#1769FF] text-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {style}
                </button>
              ))}
            </div>
          </div>

          {/* Corner Eyes & Error Correction */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">Corner Eyes</p>
              <div className="grid grid-cols-2 gap-1.5">
                {(['square', 'rounded'] as QREyeStyle[]).map((eye) => (
                  <button
                    key={eye}
                    type="button"
                    onClick={() => setEyeStyle(eye)}
                    className={`min-h-[36px] rounded-lg text-xs font-semibold capitalize border transition-colors ${
                      eyeStyle === eye
                        ? 'border-[#1769FF] bg-[#1769FF]/12 text-[#1769FF] dark:text-[#5B9BFF]'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {eye}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">Error Level</p>
              <div className="grid grid-cols-4 gap-1">
                {(['L', 'M', 'Q', 'H'] as QRErrorLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setErrorLevel(lvl)}
                    className={`min-h-[36px] rounded-lg text-xs font-bold border transition-colors ${
                      errorLevel === lvl
                        ? 'border-[#1769FF] bg-[#1769FF]/12 text-[#1769FF] dark:text-[#5B9BFF]'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
