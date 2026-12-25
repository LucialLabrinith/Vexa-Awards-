import React from 'react';
import { ArrowRight } from 'lucide-react';

interface FramedVoteButtonProps {
  label: string;
  subtitle?: string;
  onClick: () => void;
  disabled?: boolean;
  variant?: 'hero' | 'compact';
  imageSrc?: string;
  imageAlt?: string;
  icon?: 'vote' | 'tree';
  className?: string;
}

export const FramedVoteButton: React.FC<FramedVoteButtonProps> = ({
  label,
  subtitle,
  onClick,
  disabled = false,
  variant = 'hero',
  icon = 'vote',
  className = '',
}) => {
  const isHero = variant === 'hero';
  const isTree = icon === 'tree';
  const emoji = isTree ? '🎄' : '👑';

  const outerClasses = isTree
    ? 'border-[#16A34A] bg-[#DC2626] hover:bg-[#B91C1C] shadow-[0_10px_28px_rgba(220,38,38,0.35)] hover:shadow-[0_14px_34px_rgba(220,38,38,0.5)] focus-visible:ring-[#4ADE80]'
    : 'border-[#38BDF8] bg-[#7DD3FC] hover:bg-[#BAE6FD] shadow-[0_10px_28px_rgba(125,211,252,0.32)] hover:shadow-[0_14px_34px_rgba(125,211,252,0.5)] focus-visible:ring-[#0EA5E9]';

  const titleColor = isTree ? 'text-[#4ADE80]' : 'text-[#000000]';
  const subtitleColor = isTree ? 'text-[#BBF7D0]' : 'text-[#000000]/80';
  const arrowClasses = isTree
    ? 'border-[#4ADE80]/60 bg-[#991B1B] text-[#4ADE80] group-hover:bg-[#4ADE80] group-hover:text-[#7F1D1D]'
    : 'border-[#000000]/25 bg-[#000000]/10 text-[#000000] group-hover:bg-[#000000] group-hover:text-[#7DD3FC]';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`group relative w-full rounded-2xl border-2 transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 disabled:opacity-45 disabled:pointer-events-none cursor-pointer ${outerClasses} ${
        isHero ? 'h-[150px] sm:h-[172px]' : 'sm:w-[236px] h-[72px]'
      } ${className}`}
    >
      {isHero ? (
        <div className="flex h-full w-full flex-col items-center justify-center px-4 text-center">
          <div className="inline-flex items-center justify-center gap-3">
            <span className="text-3xl sm:text-5xl leading-none select-none" aria-hidden="true">
              {emoji}
            </span>
            <span
              className={`font-display text-3xl sm:text-5xl font-bold uppercase tracking-[0.16em] leading-none ${titleColor}`}
            >
              {label}
            </span>
          </div>
          {subtitle && (
            <p className={`mt-3 text-xs sm:text-sm font-semibold tracking-wide ${subtitleColor}`}>
              {subtitle}
            </p>
          )}
        </div>
      ) : (
        <div className="flex h-full w-full items-center justify-between gap-3 px-4 py-2.5 text-left">
          <div className="min-w-0">
            <p
              className={`flex items-center gap-2 font-display text-2xl font-bold uppercase tracking-[0.12em] leading-tight ${titleColor}`}
            >
              <span className="text-xl leading-none select-none" aria-hidden="true">
                {emoji}
              </span>
              <span>{label}</span>
            </p>
            {subtitle && (
              <p
                className={`mt-0.5 text-[10px] font-semibold uppercase tracking-[0.09em] truncate ${subtitleColor}`}
              >
                {subtitle}
              </p>
            )}
          </div>
          <span
            className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border transition-all duration-200 group-hover:translate-x-0.5 ${arrowClasses}`}
          >
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </div>
      )}
    </button>
  );
};
