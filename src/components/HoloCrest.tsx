import React from 'react';
import { COUNTRY_FLAGS, type VexaCountry } from '../types/vexa';

interface HoloCrestProps {
  name: string;
  country: VexaCountry;
  variant?: 'primary' | 'alt';
  compact?: boolean;
  align?: 'center' | 'left' | 'right';
}

export function getInitials(name: string): string {
  const cleaned = name
    .replace(/&/g, ' ')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'VX';
  if (parts.length === 1) {
    const word = parts[0];
    const caps = word.match(/[A-Z]/g);
    if (caps && caps.length >= 2) return `${caps[0]}${caps[1]}`;
    return word.slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const HoloCrest: React.FC<HoloCrestProps> = ({
  name,
  country,
  variant = 'primary',
  compact = false,
  align = 'center',
}) => {
  const initials = getInitials(name);
  const flag = COUNTRY_FLAGS[country];

  const alignClass =
    align === 'left'
      ? 'items-start pl-5 pr-12 text-left'
      : align === 'right'
        ? 'items-end pr-5 pl-12 text-right'
        : 'items-center text-center px-4';

  return (
    <div
      className={`relative h-full w-full overflow-hidden select-none flex flex-col justify-center ${
        variant === 'primary' ? 'vexa-holo-crest' : 'vexa-holo-crest-alt'
      } ${alignClass}`}
    >
      <svg
        viewBox="0 0 180 220"
        aria-hidden="true"
        className={`pointer-events-none absolute opacity-40 ${
          compact
            ? 'h-28 w-28'
            : align === 'left'
              ? '-left-6 top-1/2 -translate-y-1/2 h-48 w-40'
              : align === 'right'
                ? '-right-6 top-1/2 -translate-y-1/2 h-48 w-40'
                : 'left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-52 w-44'
        }`}
      >
        <defs>
          <linearGradient id={`vexaCrest-${variant}-${align}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#EFD69F" stopOpacity="0.9" />
            <stop offset="50%" stopColor="#B98AE8" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#E88DAF" stopOpacity="0.85" />
          </linearGradient>
        </defs>
        <polygon
          points="90,14 162,56 162,150 90,206 18,150 18,56"
          fill="none"
          stroke={`url(#vexaCrest-${variant}-${align})`}
          strokeWidth="1.2"
        />
        <polygon
          points="90,28 148,63 148,143 90,190 32,143 32,63"
          fill="none"
          stroke={`url(#vexaCrest-${variant}-${align})`}
          strokeWidth="0.7"
          strokeDasharray="4 4"
        />
      </svg>

      <div className="vexa-holo-sheen pointer-events-none absolute inset-0 opacity-75" />

      <div className="relative z-10 flex flex-col items-center gap-1">
        <span
          className={`font-display font-semibold tracking-tight text-transparent bg-clip-text bg-gradient-to-br from-[#EFD69F] via-[#F1EAF3] to-[#E88DAF] ${
            compact ? 'text-2xl' : 'text-4xl'
          }`}
        >
          {initials}
        </span>
        {!compact && (
          <span className="text-[11px] font-medium text-[#F1EAF3]/80 tracking-wide">
            {flag} {country}
          </span>
        )}
      </div>
    </div>
  );
};
