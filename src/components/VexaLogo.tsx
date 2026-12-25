import React, { useState } from 'react';

const VEXA_100_LOGO_SRC = '/assets/aistudio/image_ac23c6f2.png';

export const VexaLogo: React.FC<{ size?: 'sm' | 'md' | 'lg'; showTagline?: boolean }> = ({
  size = 'md',
  showTagline = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const iconSize = size === 'lg' ? 52 : size === 'sm' ? 28 : 36;
  const textClass =
    size === 'lg'
      ? 'text-3xl tracking-[0.18em]'
      : size === 'sm'
        ? 'text-sm tracking-[0.16em]'
        : 'text-lg tracking-[0.16em]';

  return (
    <span className="inline-flex flex-col items-start shrink-0">
      <span className="inline-flex items-center gap-2.5">
        {!imgFailed ? (
          <img
            src={VEXA_100_LOGO_SRC}
            alt="VEXA 100 Awards"
            onError={() => setImgFailed(true)}
            style={{ width: iconSize, height: iconSize }}
            className="shrink-0 rounded-full object-cover border border-[#D9B978]/70 shadow-[0_0_16px_rgba(217,185,120,0.3)]"
          />
        ) : (
          <span
            style={{ width: iconSize, height: iconSize }}
            className="shrink-0 rounded-full border border-[#D9B978]/80 bg-[#241634] flex items-center justify-center font-display text-sm font-bold text-[#EFD69F]"
          >
            V
          </span>
        )}
        <span className="flex flex-col leading-none">
          <span
            className={`font-display font-semibold whitespace-nowrap ${textClass}`}
            style={{ color: 'var(--vexa-text)' }}
          >
            VEXA <span className="text-[#D9B978]">100</span>
          </span>
          {size !== 'sm' && (
            <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.22em] text-[#D9B978]/85 whitespace-nowrap">
              Awards
            </span>
          )}
        </span>
      </span>
      {showTagline && (
        <span className="mt-1.5 text-[11px] tracking-wide vexa-text-muted whitespace-nowrap">
          Where fandom becomes legacy.
        </span>
      )}
    </span>
  );
};

export const VexaAwardsEmblem: React.FC<{ className?: string }> = ({
  className = 'h-16 w-16',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  if (!imgFailed) {
    return (
      <img
        src={VEXA_100_LOGO_SRC}
        alt="VEXA 100 Awards Emblem"
        onError={() => setImgFailed(true)}
        className={`${className} rounded-full object-cover border border-[#D9B978]/70 shadow-[0_0_24px_rgba(217,185,120,0.32)]`}
      />
    );
  }
  return (
    <div
      className={`${className} rounded-full border-2 border-[#D9B978] bg-[#241634] flex items-center justify-center font-display font-bold text-[#EFD69F]`}
    >
      V100
    </div>
  );
};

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
