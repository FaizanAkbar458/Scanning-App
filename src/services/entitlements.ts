/**
 * Entitlements & Billing Architecture Boundary
 * --------------------------------------------------------------------------
 * This module separates subscription/entitlement checks from the UI so a
 * real payment provider (Google Play Billing via Capacitor, or Stripe/Paddle
 * on the web) can be integrated later without rewriting any screen components.
 *
 * Current state: Free version is 100% unlocked with unlimited scans.
 * Premium billing is NOT connected yet — no fake payments or simulated unlocks.
 */

export type PlanTier = 'free' | 'pro';

export interface PremiumFeatureSpec {
  id: string;
  title: string;
  description: string;
  availableInFree: boolean;
}

export interface EntitlementState {
  tier: PlanTier;
  billingConnected: boolean;
  features: {
    csvExport: boolean;
    pdfExport: boolean;
    batchScanning: boolean;
    customThemes: boolean;
    adFree: boolean;
    advancedHistory: boolean;
  };
}

export const PLANNED_PREMIUM_FEATURES: PremiumFeatureSpec[] = [
  {
    id: 'export',
    title: 'Export History (PDF & CSV)',
    description: 'Download structured spreadsheets or printable reports of your saved scan log.',
    availableInFree: false,
  },
  {
    id: 'themes',
    title: 'Custom Accent Themes',
    description: 'Personalize the scanner interface with curated high-contrast palettes.',
    availableInFree: false,
  },
  {
    id: 'advanced',
    title: 'Advanced History Tools',
    description: 'Organize records with folders, pinned favorites, and date-range filters.',
    availableInFree: false,
  },
  {
    id: 'branded-qr',
    title: 'Logo Embeds for QR Studio',
    description: 'Place a centered brand logo or monogram inside generated QR codes.',
    availableInFree: false,
  },
  {
    id: 'ad-free',
    title: 'Ad-Free Experience',
    description: 'Guaranteed zero advertisements across web and future Android releases.',
    availableInFree: false,
  },
];

export function getEntitlementState(): EntitlementState {
  return {
    tier: 'free',
    billingConnected: false,
    features: {
      csvExport: false,
      pdfExport: false,
      batchScanning: true,
      customThemes: false,
      adFree: false,
      advancedHistory: false,
    },
  };
}
