export type AppRoute =
  | 'home'
  | 'upload'
  | 'batch'
  | 'scanner'
  | 'generator'
  | 'result'
  | 'history'
  | 'settings'
  | 'about'
  | 'premium';

export type QRContentType =
  | 'url'
  | 'unsafe_url'
  | 'text'
  | 'email'
  | 'phone'
  | 'wifi'
  | 'contact'
  | 'location'
  | 'sms'
  | 'app_link'
  | 'calendar';

export type ScanSource = 'camera' | 'image';

export type UrlRiskLevel = 'standard' | 'caution' | 'blocked';

export interface UrlSecurityAnalysis {
  level: UrlRiskLevel;
  scheme: string;
  domain: string;
  isHttps: boolean;
  canOpen: boolean;
  summary: string;
  warnings: string[];
}

export interface WifiData {
  ssid: string;
  security: string;
  password: string;
  hidden: boolean;
  passwordRedacted?: boolean;
}

export interface ContactData {
  fullName: string;
  firstName?: string;
  lastName?: string;
  organization?: string;
  title?: string;
  phones: string[];
  emails: string[];
  website?: string;
  address?: string;
  note?: string;
  rawVCard?: string;
}

export interface EmailData {
  address: string;
  subject?: string;
  body?: string;
  mailtoHref?: string;
}

export interface LocationData {
  latitude?: number;
  longitude?: number;
  query?: string;
  label?: string;
  mapsHref: string;
}

export interface SmsData {
  phone: string;
  message?: string;
}

export interface CalendarData {
  title: string;
  start?: string;
  end?: string;
  location?: string;
  description?: string;
}

export interface ParsedQRContent {
  type: QRContentType;
  typeLabel: string;
  title: string;
  preview: string;
  raw: string;
  urlSecurity?: UrlSecurityAnalysis;
  wifi?: WifiData;
  contact?: ContactData;
  email?: EmailData;
  phone?: string;
  location?: LocationData;
  sms?: SmsData;
  calendar?: CalendarData;
  safeActionHref?: string;
  safeActionLabel?: string;
}

export interface ScanRecord {
  id: string;
  timestamp: number;
  source: ScanSource;
  parsed: ParsedQRContent;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  vibration: boolean;
  sound: boolean;
  autoSwitchHistory: boolean;
  saveWifiPasswords: boolean;
}

export const APP_VERSION = '1.0.0';
