import React, { useState } from 'react';
import { CheckCircle2, Sparkles } from 'lucide-react';
import mascotGoldUrl from '../assets/images/vexa_mascot_gold_1798192574490.jpg';
import mascotOrchidUrl from '../assets/images/vexa_mascot_orchid_1798192574744.jpg';
import mascotRoseUrl from '../assets/images/vexa_mascot_rose_1798192574592.jpg';

export type MascotId = 'gold' | 'orchid' | 'rose';

export interface VexaMascotInfo {
  id: MascotId;
  name: string;
  role: string;
  greeting: string;
  src: string;
  accent: string;
  ring: string;
}

export const VEXA_MASCOTS: Record<MascotId, VexaMascotInfo> = {
  gold: {
    id: 'gold',
    name: 'Aurelia',
    role: 'Awards Guide',
    greeting: 'Ready to shine? Cast your ballots and celebrate Asia’s brightest stars.',
    src: mascotGoldUrl,
    accent: '#D9B978',
    ring: 'border-[#D9B978]/70 shadow-[0_0_24px_rgba(217,185,120,0.34)]',
  },
  orchid: {
    id: 'orchid',
    name: 'Nyx',
    role: 'Letters & Missions Companion',
    greeting: 'Every secret letter stays sealed under the tree until Dec 31st.',
    src: mascotOrchidUrl,
    accent: '#B98AE8',
    ring: 'border-[#B98AE8]/70 shadow-[0_0_24px_rgba(185,138,232,0.34)]',
  },
  rose: {
    id: 'rose',
    name: 'Pip',
    role: 'Vote & Rewards Celebrator',
    greeting: 'Every Heart and Ticket brings your favorite closer to the crown!',
    src: mascotRoseUrl,
    accent: '#E88DAF',
    ring: 'border-[#E88DAF]/70 shadow-[0_0_24px_rgba(232,141,175,0.34)]',
  },
};

const MASCOT_URLS: Record<MascotId, string> = {
  gold: mascotGoldUrl,
  orchid: mascotOrchidUrl,
  rose: mascotRoseUrl,
};

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-10 w-10',
  md: 'h-14 w-14',
  lg: 'h-20 w-20',
};

export const VexaMascotAvatar: React.FC<{
  id: MascotId;
  size?: 'sm' | 'md' | 'lg';
  animate?: boolean;
  className?: string;
}> = ({ id, size = 'md', animate = true, className = '' }) => {
  const [failed, setFailed] = useState(false);
  const mascot = VEXA_MASCOTS[id];

  return (
    <div
      className={`relative shrink-0 rounded-full overflow-hidden border-2 bg-[#17121F] ${mascot.ring} ${SIZE_CLASSES[size]} ${
        animate ? 'vexa-mascot-float' : ''
      } ${className}`}
      style={{
        ['--m-delay' as string]: id === 'gold' ? '0s' : id === 'orchid' ? '-1.4s' : '-2.8s',
      }}
    >
      {!failed ? (
        <img
          src={MASCOT_URLS[id]}
          alt={`${mascot.name}, ${mascot.role}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div
          className="flex h-full w-full items-center justify-center text-lg font-display font-bold"
          style={{ color: mascot.accent }}
        >
          ★
        </div>
      )}
    </div>
  );
};

export const VoteBurstOverlay: React.FC<{
  artistName: string;
  amount: number;
  updatedTotal: number;
  visible: boolean;
}> = ({ artistName, amount, updatedTotal, visible }) => {
  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-20 z-[80] flex justify-center px-4"
    >
      <div className="vexa-reward-pop relative flex items-center gap-3.5 rounded-2xl border border-[#D9B978]/80 bg-[#1B1326]/95 px-5 py-3.5 shadow-[0_18px_46px_rgba(0,0,0,0.65),0_0_32px_rgba(217,185,120,0.28)]">
        {/* Subtle radiating golden rays */}
        <span
          aria-hidden="true"
          className="vexa-vote-burst pointer-events-none absolute -inset-3 rounded-3xl border border-[#EFD69F]/60"
        />
        <VexaMascotAvatar id="rose" size="sm" animate={false} />
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#EFD69F]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#D9B978]" aria-hidden="true" />
            <span>Vote Confirmed</span>
          </p>
          <p className="text-sm font-semibold text-[#F1EAF3] truncate">
            +{amount} {amount === 1 ? 'vote' : 'votes'} for {artistName}
          </p>
          <p className="font-mono text-[11px] text-[#E88DAF] tabular-nums">
            Total now: {updatedTotal.toLocaleString()}
          </p>
        </div>
        <Sparkles className="h-5 w-5 text-[#D9B978] shrink-0" aria-hidden="true" />
      </div>
    </div>
  );
};
