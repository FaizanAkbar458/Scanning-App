import type {
  CalendarData,
  ContactData,
  EmailData,
  LocationData,
  ParsedQRContent,
  SmsData,
  UrlSecurityAnalysis,
  WifiData,
} from '../types/qr';

const DANGEROUS_SCHEMES = [
  'javascript:',
  'data:',
  'vbscript:',
  'file:',
  'blob:',
  'filesystem:',
  'about:',
  'chrome:',
  'edge:',
  'jar:',
  'ms-msdt:',
  'search-ms:',
  'cmd:',
  'powershell:',
];

const KNOWN_SHORTENERS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'ow.ly',
  'is.gd',
  'buff.ly',
  'rb.gy',
  'cutt.ly',
  'shorturl.at',
  'rebrand.ly',
  'lnkd.in',
  's.id',
]);

const KNOWN_APP_SCHEMES = new Set([
  'whatsapp:',
  'tg:',
  'sgnl:',
  'slack:',
  'zoommtg:',
  'spotify:',
  'instagram:',
  'fb:',
  'twitter:',
  'x:',
  'youtube:',
  'vnd.youtube:',
  'upi:',
  'paytm:',
  'market:',
  'itms-apps:',
  'facetime:',
  'skype:',
  'discord:',
]);

const SUSPICIOUS_TLDS = new Set([
  '.zip',
  '.mov',
  '.tk',
  '.ml',
  '.ga',
  '.cf',
  '.gq',
  '.top',
  '.xyz',
  '.work',
  '.click',
]);

function isIpHostname(hostname: string): boolean {
  const ipv4 = /^\d{1,3}(\.\d{1,3}){3}$/;
  const ipv6 = /^\[?[0-9a-fA-F:]+\]?$/;
  if (ipv4.test(hostname)) return true;
  if (hostname.includes(':') && ipv6.test(hostname)) return true;
  return false;
}

function unescapeWifiValue(value: string): string {
  return value
    .replace(/\\;/g, ';')
    .replace(/\\,/g, ',')
    .replace(/\\:/g, ':')
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, '\\');
}

function sanitizeTel(value: string): string {
  return value.replace(/[^0-9+*#,;()\-.\s]/g, '').trim();
}

function isSafeEmail(value: string): boolean {
  return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value.trim());
}

export function analyzeUrl(rawInput: string): UrlSecurityAnalysis {
  const trimmed = rawInput.trim();
  const lower = trimmed.toLowerCase();

  for (const scheme of DANGEROUS_SCHEMES) {
    if (lower.startsWith(scheme)) {
      return {
        level: 'blocked',
        scheme: scheme.replace(':', ''),
        domain: 'Blocked destination',
        isHttps: false,
        canOpen: false,
        summary: `Blocked unsafe "${scheme}" scheme. Opening this link is disabled to protect your device.`,
        warnings: [
          `This QR code uses an executable or local resource scheme (${scheme}).`,
          'It cannot be opened directly from QR Scanner Pro.',
        ],
      };
    }
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      level: 'blocked',
      scheme: 'invalid',
      domain: 'Invalid URL',
      isHttps: false,
      canOpen: false,
      summary: 'Malformed web address. Opening is disabled.',
      warnings: ['The address structure could not be verified as a valid HTTP or HTTPS URL.'],
    };
  }

  const scheme = parsed.protocol.replace(':', '').toLowerCase();
  if (scheme !== 'http' && scheme !== 'https') {
    return {
      level: 'blocked',
      scheme,
      domain: parsed.hostname || 'Unsupported scheme',
      isHttps: false,
      canOpen: false,
      summary: `Unsupported protocol "${scheme}:". Only HTTP and HTTPS websites can be opened directly.`,
      warnings: ['Non-web URL schemes are blocked from automatic opening for safety.'],
    };
  }

  const domain = parsed.hostname.toLowerCase();
  const warnings: string[] = [];

  if (scheme === 'http') {
    warnings.push('Uses unencrypted HTTP. Information sent to this site could be intercepted.');
  }

  if (parsed.username || parsed.password) {
    warnings.push('Contains embedded login credentials (@ symbol), which is often used to disguise the real domain.');
  }

  if (isIpHostname(domain)) {
    warnings.push('Points directly to a raw IP address instead of a registered domain name.');
  }

  if (domain.includes('xn--')) {
    warnings.push('Uses encoded international characters (punycode), which can imitate legitimate brand names.');
  }

  if (KNOWN_SHORTENERS.has(domain.replace(/^www\./, ''))) {
    warnings.push('Uses a link shortener. The final destination cannot be confirmed before opening.');
  }

  const parts = domain.split('.');
  if (parts.length >= 5) {
    warnings.push('Contains an unusually high number of subdomains, which may mask the real website.');
  }

  const hasSuspiciousTld = Array.from(SUSPICIOUS_TLDS).some((tld) => domain.endsWith(tld));
  if (hasSuspiciousTld) {
    warnings.push('Uses a domain extension frequently associated with unwanted or phishing links.');
  }

  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
    warnings.push(`Specifies a non-standard port (:${parsed.port}).`);
  }

  if (trimmed.length > 260) {
    warnings.push('Unusually long URL. Review the destination carefully.');
  }

  if (warnings.length > 0) {
    return {
      level: 'caution',
      scheme,
      domain,
      isHttps: scheme === 'https',
      canOpen: true,
      summary:
        warnings.length === 1
          ? warnings[0]
          : `${warnings.length} precautions detected. Verify the domain before opening.`,
      warnings,
    };
  }

  return {
    level: 'standard',
    scheme,
    domain,
    isHttps: true,
    canOpen: true,
    summary: 'Valid HTTPS address format. HTTPS encrypts your connection, but always verify the domain you trust before signing in.',
    warnings: [],
  };
}

function parseWifi(raw: string): WifiData | null {
  if (!/^WIFI:/i.test(raw)) return null;
  const body = raw.slice(5);
  const fields: Record<string, string> = {};
  const regex = /([A-Z]):((?:\\.|[^;])*);/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(body)) !== null) {
    fields[match[1].toUpperCase()] = unescapeWifiValue(match[2]);
  }
  const ssid = fields['S'] || '';
  if (!ssid) return null;
  const rawType = (fields['T'] || 'nopass').toUpperCase();
  const security =
    rawType === 'NOPASS' || rawType === 'NONE'
      ? 'Open (No password)'
      : rawType === 'WPA'
        ? 'WPA / WPA2'
        : rawType === 'SAE'
          ? 'WPA3 (SAE)'
          : rawType;
  return {
    ssid,
    security,
    password: fields['P'] || '',
    hidden: (fields['H'] || '').toLowerCase() === 'true',
  };
}

function parseVCard(raw: string): ContactData | null {
  if (!/BEGIN:VCARD/i.test(raw)) return null;
  const lines = raw.split(/\r?\n/);
  let fullName = '';
  let firstName = '';
  let lastName = '';
  let organization = '';
  let title = '';
  const phones: string[] = [];
  const emails: string[] = [];
  let website = '';
  let address = '';
  let note = '';

  for (const line of lines) {
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const keyPart = line.slice(0, idx).toUpperCase();
    const key = keyPart.split(';')[0];
    const value = line.slice(idx + 1).trim();
    if (!value) continue;

    switch (key) {
      case 'FN':
        fullName = value;
        break;
      case 'N': {
        const parts = value.split(';');
        lastName = (parts[0] || '').trim();
        firstName = (parts[1] || '').trim();
        break;
      }
      case 'ORG':
        organization = value.replace(/;/g, ', ').trim();
        break;
      case 'TITLE':
        title = value;
        break;
      case 'TEL':
        phones.push(value);
        break;
      case 'EMAIL':
        emails.push(value);
        break;
      case 'URL':
        website = value;
        break;
      case 'ADR':
        address = value
          .split(';')
          .map((s) => s.trim())
          .filter(Boolean)
          .join(', ');
        break;
      case 'NOTE':
        note = value.replace(/\\n/g, '\n');
        break;
    }
  }

  const resolvedName = fullName || `${firstName} ${lastName}`.trim() || organization || 'Contact Card';
  return {
    fullName: resolvedName,
    firstName: firstName || undefined,
    lastName: lastName || undefined,
    organization: organization || undefined,
    title: title || undefined,
    phones,
    emails,
    website: website || undefined,
    address: address || undefined,
    note: note || undefined,
    rawVCard: raw,
  };
}

function parseMeCard(raw: string): ContactData | null {
  if (!/^MECARD:/i.test(raw)) return null;
  const body = raw.slice(7);
  const phones: string[] = [];
  const emails: string[] = [];
  let fullName = '';
  let organization = '';
  let address = '';
  let website = '';
  let note = '';

  const regex = /([A-Z]+):((?:\\.|[^;])*);/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(body)) !== null) {
    const key = match[1].toUpperCase();
    const val = unescapeWifiValue(match[2]).trim();
    if (!val) continue;
    if (key === 'N') {
      const parts = val.split(',');
      fullName = parts.length >= 2 ? `${parts[1].trim()} ${parts[0].trim()}`.trim() : val;
    } else if (key === 'TEL') {
      phones.push(val);
    } else if (key === 'EMAIL') {
      emails.push(val);
    } else if (key === 'ORG') {
      organization = val;
    } else if (key === 'ADR') {
      address = val;
    } else if (key === 'URL') {
      website = val;
    } else if (key === 'NOTE') {
      note = val;
    }
  }

  if (!fullName && phones.length === 0 && emails.length === 0) return null;
  return {
    fullName: fullName || organization || 'Contact Card',
    organization: organization || undefined,
    phones,
    emails,
    address: address || undefined,
    website: website || undefined,
    note: note || undefined,
  };
}

function parseEmail(raw: string): EmailData | null {
  if (/^mailto:/i.test(raw)) {
    const rest = raw.slice(7);
    const [addrPart, queryPart] = rest.split('?');
    const address = decodeURIComponent(addrPart || '').trim();
    if (!isSafeEmail(address)) return null;
    const params = new URLSearchParams(queryPart || '');
    const subject = params.get('subject') || undefined;
    const body = params.get('body') || undefined;
    const mailParams = new URLSearchParams();
    if (subject) mailParams.set('subject', subject);
    if (body) mailParams.set('body', body);
    const qs = mailParams.toString();
    return {
      address,
      subject,
      body,
      mailtoHref: `mailto:${encodeURIComponent(address)}${qs ? `?${qs}` : ''}`,
    };
  }

  if (/^MATMSG:/i.test(raw)) {
    const toMatch = raw.match(/TO:([^;]*);/i);
    const subMatch = raw.match(/SUB:([^;]*);/i);
    const bodyMatch = raw.match(/BODY:([^;]*);/i);
    const address = (toMatch?.[1] || '').trim();
    if (!isSafeEmail(address)) return null;
    const subject = subMatch?.[1]?.trim() || undefined;
    const body = bodyMatch?.[1]?.trim() || undefined;
    const mailParams = new URLSearchParams();
    if (subject) mailParams.set('subject', subject);
    if (body) mailParams.set('body', body);
    const qs = mailParams.toString();
    return {
      address,
      subject,
      body,
      mailtoHref: `mailto:${encodeURIComponent(address)}${qs ? `?${qs}` : ''}`,
    };
  }

  if (isSafeEmail(raw)) {
    const address = raw.trim();
    return {
      address,
      mailtoHref: `mailto:${encodeURIComponent(address)}`,
    };
  }

  return null;
}

function parseGeo(raw: string): LocationData | null {
  if (/^geo:/i.test(raw)) {
    const rest = raw.slice(4);
    const [coordPart, queryPart] = rest.split('?');
    const [latStr, lngStr] = (coordPart || '').split(',');
    const lat = Number(latStr);
    const lng = Number(lngStr);
    const params = new URLSearchParams(queryPart || '');
    const query = params.get('q') || undefined;
    if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
      return {
        latitude: lat,
        longitude: lng,
        query,
        label: query || `${lat.toFixed(6)}, ${lng.toFixed(6)}`,
        mapsHref: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lng}`)}`,
      };
    }
    if (query) {
      return {
        query,
        label: query,
        mapsHref: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`,
      };
    }
  }
  return null;
}

function parseSms(raw: string): SmsData | null {
  if (/^(sms|smsto):/i.test(raw)) {
    const rest = raw.replace(/^(sms|smsto):/i, '');
    const parts = rest.split(':');
    const phone = sanitizeTel(parts[0] || '');
    const message = parts.slice(1).join(':').trim() || undefined;
    if (!phone) return null;
    return { phone, message };
  }
  return null;
}

function parseCalendar(raw: string): CalendarData | null {
  if (!/BEGIN:VEVENT/i.test(raw)) return null;
  const get = (key: string) => {
    const m = raw.match(new RegExp(`^${key}(?:;[^:]*)?:(.+)$`, 'im'));
    return m ? m[1].trim() : undefined;
  };
  return {
    title: get('SUMMARY') || 'Calendar Event',
    start: get('DTSTART'),
    end: get('DTEND'),
    location: get('LOCATION'),
    description: get('DESCRIPTION')?.replace(/\\n/g, '\n'),
  };
}

function isMapUrl(raw: string): LocationData | null {
  try {
    const u = new URL(raw);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    const host = u.hostname.toLowerCase();
    const isGoogleMaps =
      (host.includes('google.') && u.pathname.startsWith('/maps')) ||
      host === 'maps.google.com' ||
      host === 'goo.gl' && u.pathname.startsWith('/maps') ||
      host === 'maps.app.goo.gl';
    const isAppleMaps = host === 'maps.apple.com';
    const isOsm = host === 'openstreetmap.org' || host === 'www.openstreetmap.org';

    if (isGoogleMaps || isAppleMaps || isOsm) {
      const q = u.searchParams.get('q') || u.searchParams.get('query') || undefined;
      return {
        query: q,
        label: q || `${host}${u.pathname !== '/' ? u.pathname : ''}`,
        mapsHref: u.toString(),
      };
    }
  } catch {
    return null;
  }
  return null;
}

export function parseQRContent(rawInput: string): ParsedQRContent {
  const raw = rawInput.trim();
  const lower = raw.toLowerCase();

  // 1. Explicitly block dangerous executable schemes before anything else
  for (const scheme of DANGEROUS_SCHEMES) {
    if (lower.startsWith(scheme)) {
      const analysis = analyzeUrl(raw);
      return {
        type: 'unsafe_url',
        typeLabel: 'Blocked Scheme',
        title: 'Unsafe Link Blocked',
        preview: raw.slice(0, 90),
        raw,
        urlSecurity: analysis,
      };
    }
  }

  // 2. Wi-Fi configuration
  const wifi = parseWifi(raw);
  if (wifi) {
    return {
      type: 'wifi',
      typeLabel: 'Wi-Fi Network',
      title: wifi.ssid,
      preview: `${wifi.ssid} · ${wifi.security}`,
      raw,
      wifi,
    };
  }

  // 3. Contact (vCard / MECARD)
  const contact = parseVCard(raw) || parseMeCard(raw);
  if (contact) {
    const contactDetail = contact.phones[0] || contact.emails[0] || contact.organization || 'Contact details';
    return {
      type: 'contact',
      typeLabel: 'Contact Card',
      title: contact.fullName,
      preview: contactDetail,
      raw,
      contact,
    };
  }

  // 4. Calendar Event
  const calendar = parseCalendar(raw);
  if (calendar) {
    return {
      type: 'calendar',
      typeLabel: 'Calendar Event',
      title: calendar.title,
      preview: calendar.location || calendar.start || 'Event details',
      raw,
      calendar,
    };
  }

  // 5. Geo Location
  const geo = parseGeo(raw);
  if (geo) {
    return {
      type: 'location',
      typeLabel: 'Location',
      title: geo.label || 'Map Coordinates',
      preview: geo.label || 'Open in maps',
      raw,
      location: geo,
      safeActionHref: geo.mapsHref,
      safeActionLabel: 'Open in Maps',
    };
  }

  // 6. Email
  const email = parseEmail(raw);
  if (email) {
    return {
      type: 'email',
      typeLabel: 'Email Address',
      title: email.address,
      preview: email.subject ? `${email.address} · ${email.subject}` : email.address,
      raw,
      email,
      safeActionHref: email.mailtoHref,
      safeActionLabel: 'Open Email',
    };
  }

  // 7. SMS
  const sms = parseSms(raw);
  if (sms) {
    return {
      type: 'sms',
      typeLabel: 'SMS Message',
      title: sms.phone,
      preview: sms.message ? `${sms.phone} · ${sms.message}` : sms.phone,
      raw,
      sms,
      safeActionHref: `sms:${sms.phone}${sms.message ? `?body=${encodeURIComponent(sms.message)}` : ''}`,
      safeActionLabel: 'Compose SMS',
    };
  }

  // 8. Phone number
  if (/^tel:/i.test(raw)) {
    const cleaned = sanitizeTel(raw.slice(4));
    if (cleaned) {
      return {
        type: 'phone',
        typeLabel: 'Phone Number',
        title: cleaned,
        preview: cleaned,
        raw,
        phone: cleaned,
        safeActionHref: `tel:${cleaned}`,
        safeActionLabel: 'Call Number',
      };
    }
  }

  const standalonePhone = sanitizeTel(raw);
  if (/^\+?[\d\s\-().]{7,20}$/.test(raw) && standalonePhone.replace(/\D/g, '').length >= 7) {
    return {
      type: 'phone',
      typeLabel: 'Phone Number',
      title: standalonePhone,
      preview: standalonePhone,
      raw,
      phone: standalonePhone,
      safeActionHref: `tel:${standalonePhone.replace(/\s+/g, '')}`,
      safeActionLabel: 'Call Number',
    };
  }

  // 9. Website URL or Map URL
  if (/^https?:\/\//i.test(raw)) {
    const mapLoc = isMapUrl(raw);
    const analysis = analyzeUrl(raw);
    if (mapLoc && analysis.canOpen) {
      return {
        type: 'location',
        typeLabel: 'Map Link',
        title: mapLoc.label || analysis.domain,
        preview: analysis.domain,
        raw,
        location: mapLoc,
        urlSecurity: analysis,
        safeActionHref: mapLoc.mapsHref,
        safeActionLabel: 'Open in Maps',
      };
    }
    return {
      type: analysis.canOpen ? 'url' : 'unsafe_url',
      typeLabel: analysis.canOpen ? 'Website URL' : 'Blocked Link',
      title: analysis.domain,
      preview: raw,
      raw,
      urlSecurity: analysis,
      safeActionHref: analysis.canOpen ? raw : undefined,
      safeActionLabel: analysis.canOpen ? 'Open Website' : undefined,
    };
  }

  // Bare domain (e.g., example.org/page)
  if (/^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(raw) && !raw.includes(' ')) {
    const candidate = `https://${raw}`;
    const analysis = analyzeUrl(candidate);
    if (analysis.canOpen) {
      return {
        type: 'url',
        typeLabel: 'Website URL',
        title: analysis.domain,
        preview: candidate,
        raw,
        urlSecurity: analysis,
        safeActionHref: candidate,
        safeActionLabel: 'Open Website',
      };
    }
  }

  // 10. Known deep-link / app link schemes (displayed safely, never auto-launched)
  const schemeMatch = lower.match(/^([a-z][a-z0-9+.-]*:)/);
  if (schemeMatch && KNOWN_APP_SCHEMES.has(schemeMatch[1])) {
    return {
      type: 'app_link',
      typeLabel: 'Application Link',
      title: schemeMatch[1].replace(':', '').toUpperCase() + ' Link',
      preview: raw.slice(0, 90),
      raw,
    };
  }

  // 11. Default: Plain Text
  return {
    type: 'text',
    typeLabel: 'Plain Text',
    title: raw.length > 42 ? `${raw.slice(0, 42)}…` : raw,
    preview: raw.length > 90 ? `${raw.slice(0, 90)}…` : raw,
    raw,
  };
}

export function buildVCardString(contact: ContactData): string {
  if (contact.rawVCard) return contact.rawVCard;
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${contact.fullName}`];
  if (contact.organization) lines.push(`ORG:${contact.organization}`);
  if (contact.title) lines.push(`TITLE:${contact.title}`);
  for (const p of contact.phones) lines.push(`TEL:${p}`);
  for (const e of contact.emails) lines.push(`EMAIL:${e}`);
  if (contact.website && /^https?:\/\//i.test(contact.website)) {
    lines.push(`URL:${contact.website}`);
  }
  if (contact.address) lines.push(`ADR:;;${contact.address}`);
  if (contact.note) lines.push(`NOTE:${contact.note.replace(/\n/g, '\\n')}`);
  lines.push('END:VCARD');
  return lines.join('\r\n');
}
