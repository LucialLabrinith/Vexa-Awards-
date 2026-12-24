import React from 'react';

export const VexaLogo: React.FC<{ size?: 'sm' | 'md' | 'lg'; showTagline?: boolean }> = ({
  size = 'md',
  showTagline = false,
}) => {
  const iconSize = size === 'lg' ? 38 : size === 'sm' ? 22 : 28;
  const textClass =
    size === 'lg'
      ? 'text-4xl tracking-[0.22em]'
      : size === 'sm'
        ? 'text-base tracking-[0.18em]'
        : 'text-xl tracking-[0.2em]';

  return (
    <span className="inline-flex flex-col items-start shrink-0">
      <span className="inline-flex items-center gap-2.5">
        <svg
          width={iconSize}
          height={iconSize}
          viewBox="0 0 40 40"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <defs>
            <linearGradient id="vexaBrandGrad" x1="0" y1="0" x2="40" y2="40">
              <stop offset="0%" stopColor="#EFD69F" />
              <stop offset="55%" stopColor="#D9B978" />
              <stop offset="100%" stopColor="#E88DAF" />
            </linearGradient>
          </defs>
          <polygon
            points="20,2 37,11.5 37,28.5 20,38 3,28.5 3,11.5"
            stroke="url(#vexaBrandGrad)"
            strokeWidth="1.6"
            fill="rgba(48,32,60,0.45)"
          />
          <path
            d="M11 13L20 29L29 13"
            stroke="url(#vexaBrandGrad)"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="11" r="1.8" fill="#B98AE8" />
        </svg>
        <span
          className={`font-display font-semibold whitespace-nowrap ${textClass}`}
          style={{ color: 'var(--vexa-text)' }}
        >
          VEXA
        </span>
      </span>
      {showTagline && (
        <span className="mt-1 text-[11px] tracking-wide vexa-text-muted whitespace-nowrap">
          Where fandom becomes legacy.
        </span>
      )}
    </span>
  );
};

export const VexaAwardsEmblem: React.FC<{ className?: string }> = ({
  className = 'h-16 w-16',
}) => (
  <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="vexaEmblemGrad" x1="0" y1="0" x2="80" y2="80">
        <stop offset="0%" stopColor="#EFD69F" />
        <stop offset="50%" stopColor="#D9B978" />
        <stop offset="100%" stopColor="#B98AE8" />
      </linearGradient>
    </defs>
    <circle cx="40" cy="40" r="35" stroke="url(#vexaEmblemGrad)" strokeWidth="1.5" opacity="0.65" />
    <circle
      cx="40"
      cy="40"
      r="28"
      stroke="url(#vexaEmblemGrad)"
      strokeWidth="1"
      strokeDasharray="3 4"
    />
    <path
      d="M40 16L45 31L60 35L45 39L40 54L35 39L20 35L35 31L40 16Z"
      fill="url(#vexaEmblemGrad)"
      opacity="0.9"
    />
    <path d="M27 59L40 65L53 59" stroke="#E88DAF" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

export const VexaCommunityEmblem: React.FC<{ className?: string }> = ({
  className = 'h-14 w-14',
}) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="vexaComGrad" x1="0" y1="0" x2="64" y2="64">
        <stop offset="0%" stopColor="#E88DAF" />
        <stop offset="100%" stopColor="#B98AE8" />
      </linearGradient>
    </defs>
    <circle cx="25" cy="29" r="14" stroke="url(#vexaComGrad)" strokeWidth="1.6" />
    <circle cx="39" cy="29" r="14" stroke="#D9B978" strokeWidth="1.6" />
    <path d="M32 19L35 29L32 39L29 29L32 19Z" fill="#EFD69F" opacity="0.7" />
  </svg>
);
