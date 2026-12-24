import React from 'react';
import {
  Globe,
  ShieldAlert,
  FileText,
  Mail,
  Phone,
  Wifi,
  UserRound,
  MapPin,
  MessageSquare,
  Smartphone,
  Calendar,
} from 'lucide-react';
import type { QRContentType } from '../types/qr';

interface ContentTypeIconProps {
  type: QRContentType;
  size?: 'sm' | 'md' | 'lg';
}

const STYLE_MAP: Record<
  QRContentType,
  { icon: React.ComponentType<{ className?: string }>; bg: string; fg: string }
> = {
  url: { icon: Globe, bg: 'bg-[#1769FF]/12 dark:bg-[#3985FF]/18', fg: 'text-[#1769FF] dark:text-[#5B9BFF]' },
  unsafe_url: { icon: ShieldAlert, bg: 'bg-[#F04452]/14 dark:bg-[#F04452]/20', fg: 'text-[#F04452]' },
  text: { icon: FileText, bg: 'bg-amber-500/14 dark:bg-amber-400/18', fg: 'text-amber-600 dark:text-amber-400' },
  email: { icon: Mail, bg: 'bg-orange-500/14 dark:bg-orange-400/18', fg: 'text-orange-600 dark:text-orange-400' },
  phone: { icon: Phone, bg: 'bg-[#16C784]/14 dark:bg-[#16C784]/20', fg: 'text-[#0E9F68] dark:text-[#16C784]' },
  wifi: { icon: Wifi, bg: 'bg-cyan-500/14 dark:bg-cyan-400/18', fg: 'text-cyan-700 dark:text-cyan-400' },
  contact: { icon: UserRound, bg: 'bg-indigo-500/14 dark:bg-indigo-400/18', fg: 'text-indigo-600 dark:text-indigo-400' },
  location: { icon: MapPin, bg: 'bg-rose-500/14 dark:bg-rose-400/18', fg: 'text-rose-600 dark:text-rose-400' },
  sms: { icon: MessageSquare, bg: 'bg-teal-500/14 dark:bg-teal-400/18', fg: 'text-teal-700 dark:text-teal-400' },
  app_link: { icon: Smartphone, bg: 'bg-sky-500/14 dark:bg-sky-400/18', fg: 'text-sky-600 dark:text-sky-400' },
  calendar: { icon: Calendar, bg: 'bg-blue-600/14 dark:bg-blue-400/18', fg: 'text-blue-600 dark:text-blue-400' },
};

export const ContentTypeIcon: React.FC<ContentTypeIconProps> = ({ type, size = 'md' }) => {
  const { icon: Icon, bg, fg } = STYLE_MAP[type] || STYLE_MAP.text;
  const dims =
    size === 'sm'
      ? 'w-9 h-9 rounded-xl'
      : size === 'lg'
        ? 'w-14 h-14 rounded-2xl'
        : 'w-11 h-11 rounded-2xl';
  const iconSize = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-7 h-7' : 'w-5 h-5';

  return (
    <div className={`${dims} ${bg} ${fg} flex items-center justify-center shrink-0`}>
      <Icon className={iconSize} />
    </div>
  );
};
