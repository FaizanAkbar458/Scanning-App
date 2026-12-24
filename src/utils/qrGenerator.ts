import QRCode from 'qrcode';

export type QRDotStyle = 'square' | 'rounded' | 'dots';
export type QREyeStyle = 'square' | 'rounded';
export type QRErrorLevel = 'L' | 'M' | 'Q' | 'H';

export interface QRStyleOptions {
  fgColor: string;
  bgColor: string;
  dotStyle: QRDotStyle;
  eyeStyle: QREyeStyle;
  errorLevel: QRErrorLevel;
  margin: number;
  size: number;
}

export interface QRGeneratorPayloadInput {
  mode: 'url' | 'text' | 'wifi' | 'contact';
  url?: string;
  text?: string;
  wifiSsid?: string;
  wifiPassword?: string;
  wifiSecurity?: 'WPA' | 'WEP' | 'nopass' | 'SAE';
  wifiHidden?: boolean;
  contactFirstName?: string;
  contactLastName?: string;
  contactPhone?: string;
  contactEmail?: string;
  contactOrg?: string;
  contactWebsite?: string;
}

function escapeWifi(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/:/g, '\\:');
}

function escapeVCard(val: string): string {
  return val.replace(/\r?\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
}

export function buildGeneratorPayload(input: QRGeneratorPayloadInput): { payload: string; error?: string } {
  switch (input.mode) {
    case 'url': {
      const raw = (input.url || '').trim();
      if (!raw) return { payload: '', error: 'Enter a website URL to generate a QR code.' };
      const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
      try {
        const u = new URL(normalized);
        if (u.protocol !== 'http:' && u.protocol !== 'https:') {
          return { payload: '', error: 'Only HTTP and HTTPS web addresses are supported.' };
        }
        return { payload: u.toString() };
      } catch {
        return { payload: '', error: 'Please enter a valid web address (e.g. https://example.org).' };
      }
    }
    case 'text': {
      const txt = (input.text || '').trim();
      if (!txt) return { payload: '', error: 'Enter some text to encode.' };
      if (txt.length > 1800) return { payload: '', error: 'Keep text under 1,800 characters for reliable scanning.' };
      return { payload: txt };
    }
    case 'wifi': {
      const ssid = (input.wifiSsid || '').trim();
      if (!ssid) return { payload: '', error: 'Enter a Wi-Fi network name (SSID).' };
      const security = input.wifiSecurity || 'WPA';
      const pass = security === 'nopass' ? '' : (input.wifiPassword || '');
      const hidden = input.wifiHidden ? 'H:true;' : '';
      return {
        payload: `WIFI:T:${security};S:${escapeWifi(ssid)};P:${escapeWifi(pass)};${hidden};`,
      };
    }
    case 'contact': {
      const first = (input.contactFirstName || '').trim();
      const last = (input.contactLastName || '').trim();
      const phone = (input.contactPhone || '').trim();
      const email = (input.contactEmail || '').trim();
      const org = (input.contactOrg || '').trim();
      const site = (input.contactWebsite || '').trim();
      if (!first && !last && !phone && !email && !org) {
        return { payload: '', error: 'Enter at least a name, phone number, email, or organization.' };
      }
      const fullName = `${first} ${last}`.trim() || org;
      const lines = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `N:${escapeVCard(last)};${escapeVCard(first)};;;`,
        `FN:${escapeVCard(fullName)}`,
      ];
      if (org) lines.push(`ORG:${escapeVCard(org)}`);
      if (phone) lines.push(`TEL:${phone}`);
      if (email) lines.push(`EMAIL:${email}`);
      if (site) {
        const normSite = /^https?:\/\//i.test(site) ? site : `https://${site}`;
        lines.push(`URL:${normSite}`);
      }
      lines.push('END:VCARD');
      return { payload: lines.join('\r\n') };
    }
  }
}

function isFinderZone(row: number, col: number, count: number): boolean {
  const inTopLeft = row < 7 && col < 7;
  const inTopRight = row < 7 && col >= count - 7;
  const inBottomLeft = row >= count - 7 && col < 7;
  return inTopLeft || inTopRight || inBottomLeft;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function renderStyledQRToCanvas(
  canvas: HTMLCanvasElement,
  payload: string,
  options: QRStyleOptions,
): void {
  const qr = QRCode.create(payload, { errorCorrectionLevel: options.errorLevel });
  const moduleCount = qr.modules.size;
  const totalModules = moduleCount + options.margin * 2;
  const size = options.size;
  const cell = size / totalModules;

  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = options.bgColor;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = options.fgColor;

  // Draw data modules (skipping the three 7x7 finder corners)
  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      if (isFinderZone(row, col, moduleCount)) continue;
      if (!qr.modules.get(row, col)) continue;

      const x = (col + options.margin) * cell;
      const y = (row + options.margin) * cell;

      if (options.dotStyle === 'dots') {
        const cx = x + cell / 2;
        const cy = y + cell / 2;
        ctx.beginPath();
        ctx.arc(cx, cy, cell * 0.43, 0, Math.PI * 2);
        ctx.fill();
      } else if (options.dotStyle === 'rounded') {
        const pad = cell * 0.06;
        drawRoundedRect(ctx, x + pad, y + pad, cell - pad * 2, cell - pad * 2, cell * 0.3);
        ctx.fill();
      } else {
        // Slight overlap avoids hairline seams on fractional cell widths
        ctx.fillRect(x - 0.3, y - 0.3, cell + 0.6, cell + 0.6);
      }
    }
  }

  // Draw three crisp finder eyes
  const eyes = [
    { row: 0, col: 0 },
    { row: 0, col: moduleCount - 7 },
    { row: moduleCount - 7, col: 0 },
  ];

  for (const eye of eyes) {
    const ox = (eye.col + options.margin) * cell;
    const oy = (eye.row + options.margin) * cell;
    const outerSize = 7 * cell;
    const innerHoleSize = 5 * cell;
    const dotSize = 3 * cell;

    if (options.eyeStyle === 'rounded') {
      ctx.fillStyle = options.fgColor;
      drawRoundedRect(ctx, ox, oy, outerSize, outerSize, cell * 1.65);
      ctx.fill();

      ctx.fillStyle = options.bgColor;
      drawRoundedRect(ctx, ox + cell, oy + cell, innerHoleSize, innerHoleSize, cell * 1.05);
      ctx.fill();

      ctx.fillStyle = options.fgColor;
      drawRoundedRect(ctx, ox + cell * 2, oy + cell * 2, dotSize, dotSize, cell * 0.72);
      ctx.fill();
    } else {
      ctx.fillStyle = options.fgColor;
      ctx.fillRect(ox, oy, outerSize, outerSize);

      ctx.fillStyle = options.bgColor;
      ctx.fillRect(ox + cell, oy + cell, innerHoleSize, innerHoleSize);

      ctx.fillStyle = options.fgColor;
      ctx.fillRect(ox + cell * 2, oy + cell * 2, dotSize, dotSize);
    }
  }
}

export function buildStyledQRSvg(payload: string, options: QRStyleOptions): string {
  const qr = QRCode.create(payload, { errorCorrectionLevel: options.errorLevel });
  const moduleCount = qr.modules.size;
  const totalModules = moduleCount + options.margin * 2;
  const size = options.size;
  const cell = size / totalModules;

  const escAttr = (val: string) => val.replace(/[^#a-zA-Z0-9(),.\s]/g, '');
  const fg = escAttr(options.fgColor);
  const bg = escAttr(options.bgColor);

  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" shape-rendering="geometricPrecision">`,
    `<rect width="${size}" height="${size}" fill="${bg}" />`,
  ];

  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      if (isFinderZone(row, col, moduleCount)) continue;
      if (!qr.modules.get(row, col)) continue;
      const x = (col + options.margin) * cell;
      const y = (row + options.margin) * cell;
      if (options.dotStyle === 'dots') {
        parts.push(
          `<circle cx="${(x + cell / 2).toFixed(2)}" cy="${(y + cell / 2).toFixed(2)}" r="${(cell * 0.43).toFixed(2)}" fill="${fg}" />`,
        );
      } else if (options.dotStyle === 'rounded') {
        const pad = cell * 0.06;
        parts.push(
          `<rect x="${(x + pad).toFixed(2)}" y="${(y + pad).toFixed(2)}" width="${(cell - pad * 2).toFixed(2)}" height="${(cell - pad * 2).toFixed(2)}" rx="${(cell * 0.3).toFixed(2)}" fill="${fg}" />`,
        );
      } else {
        parts.push(
          `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${(cell + 0.3).toFixed(2)}" height="${(cell + 0.3).toFixed(2)}" fill="${fg}" />`,
        );
      }
    }
  }

  const eyes = [
    { row: 0, col: 0 },
    { row: 0, col: moduleCount - 7 },
    { row: moduleCount - 7, col: 0 },
  ];
  for (const eye of eyes) {
    const ox = (eye.col + options.margin) * cell;
    const oy = (eye.row + options.margin) * cell;
    const rOuter = options.eyeStyle === 'rounded' ? cell * 1.65 : 0;
    const rMid = options.eyeStyle === 'rounded' ? cell * 1.05 : 0;
    const rInner = options.eyeStyle === 'rounded' ? cell * 0.72 : 0;
    parts.push(
      `<rect x="${ox.toFixed(2)}" y="${oy.toFixed(2)}" width="${(7 * cell).toFixed(2)}" height="${(7 * cell).toFixed(2)}" rx="${rOuter.toFixed(2)}" fill="${fg}" />`,
      `<rect x="${(ox + cell).toFixed(2)}" y="${(oy + cell).toFixed(2)}" width="${(5 * cell).toFixed(2)}" height="${(5 * cell).toFixed(2)}" rx="${rMid.toFixed(2)}" fill="${bg}" />`,
      `<rect x="${(ox + 2 * cell).toFixed(2)}" y="${(oy + 2 * cell).toFixed(2)}" width="${(3 * cell).toFixed(2)}" height="${(3 * cell).toFixed(2)}" rx="${rInner.toFixed(2)}" fill="${fg}" />`,
    );
  }

  parts.push('</svg>');
  return parts.join('');
}

export async function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'));
}

export function getContrastRatioWarning(fgHex: string, bgHex: string): boolean {
  const hexToLum = (hex: string) => {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return 0.5;
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    const ch = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
    return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
  };
  const l1 = hexToLum(fgHex);
  const l2 = hexToLum(bgHex);
  const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  return ratio < 3.0;
}
