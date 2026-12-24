import React from 'react';

interface BrandLogoProps {
  size?: number;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 40, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="qrpro-grad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3985FF" />
          <stop offset="100%" stopColor="#1769FF" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#qrpro-grad)" />
      {/* Corner brackets */}
      <path d="M12 22V17C12 14.2386 14.2386 12 17 12H22" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M42 12H47C49.7614 12 52 14.2386 52 17V22" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M52 42V47C52 49.7614 49.7614 52 47 52H42" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M22 52H17C14.2386 52 12 49.7614 12 47V42" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
      {/* QR Finder squares */}
      <rect x="19" y="19" width="11" height="11" rx="2.5" stroke="#FFFFFF" strokeWidth="2.6" />
      <rect x="22.8" y="22.8" width="3.4" height="3.4" rx="0.8" fill="#FFFFFF" />
      <rect x="34" y="19" width="11" height="11" rx="2.5" stroke="#FFFFFF" strokeWidth="2.6" />
      <rect x="37.8" y="22.8" width="3.4" height="3.4" rx="0.8" fill="#FFFFFF" />
      <rect x="19" y="34" width="11" height="11" rx="2.5" stroke="#FFFFFF" strokeWidth="2.6" />
      <rect x="22.8" y="37.8" width="3.4" height="3.4" rx="0.8" fill="#FFFFFF" />
      {/* Data modules */}
      <rect x="34" y="34" width="4.4" height="4.4" rx="1" fill="#FFFFFF" />
      <rect x="40.6" y="34" width="4.4" height="4.4" rx="1" fill="#FFFFFF" />
      <rect x="34" y="40.6" width="4.4" height="4.4" rx="1" fill="#FFFFFF" />
      <rect x="40.6" y="40.6" width="4.4" height="4.4" rx="1" fill="#FFFFFF" fillOpacity="0.72" />
      {/* Scan highlight line */}
      <rect x="11" y="31" width="42" height="2.1" rx="1" fill="#FFFFFF" fillOpacity="0.88" />
    </svg>
  );
};
