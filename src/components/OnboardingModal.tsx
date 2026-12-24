import React, { useState } from 'react';
import {
  Award,
  Heart,
  Ticket,
  Users,
  Mail,
  Trophy,
  Compass,
  ArrowLeft,
  ArrowRight,
  X,
} from 'lucide-react';
import { useVexa } from '../context/VexaContext';

const STEPS = [
  {
    title: 'Welcome to VEXA',
    copy: 'Welcome to VEXA. Your favourite artists, your favourite communities, and your voice all belong here.',
    icon: Compass,
    accent: 'text-[#D9B978] bg-[#D9B978]/15 border-[#D9B978]/40',
  },
  {
    title: 'Awards',
    copy: 'Discover the nominees and support your favourites during official award campaigns.',
    icon: Award,
    accent: 'text-[#EFD69F] bg-[#D9B978]/15 border-[#D9B978]/40',
  },
  {
    title: 'Daily Rewards',
    copy: 'Collect daily rewards and complete missions to earn Hearts.',
    icon: Heart,
    accent: 'text-[#E88DAF] bg-[#E88DAF]/15 border-[#E88DAF]/40',
  },
  {
    title: 'Voting',
    copy: 'Use your voting tickets to support your favourite nominees.',
    icon: Ticket,
    accent: 'text-[#B98AE8] bg-[#B98AE8]/15 border-[#B98AE8]/40',
  },
  {
    title: 'Communities',
    copy: 'Find your fandom, create connections and participate together.',
    icon: Users,
    accent: 'text-[#E88DAF] bg-[#E88DAF]/15 border-[#E88DAF]/40',
  },
  {
    title: 'Letters',
    copy: 'Your words deserve a place too. Write a letter to your favourite artist.',
    icon: Mail,
    accent: 'text-[#D9B978] bg-[#D9B978]/15 border-[#D9B978]/40',
  },
  {
    title: 'Leaderboards',
    copy: 'Follow the competition and watch the awards season unfold.',
    icon: Trophy,
    accent: 'text-[#B98AE8] bg-[#B98AE8]/15 border-[#B98AE8]/40',
  },
];

export const OnboardingModal: React.FC = () => {
  const { showOnboarding, completeOnboarding, user, artists, updateProfile } = useVexa();
  const [step, setStep] = useState(0);
  const [usernameDraft, setUsernameDraft] = useState(user?.username || '');
  const [favArtistId, setFavArtistId] = useState(user?.favoriteArtistId || '');

  if (!showOnboarding) return null;

  const current = STEPS[step];
  const Icon = current.icon;
  const isLast = step === STEPS.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="VEXA Guided Introduction"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0D0914]/82 backdrop-blur-md"
    >
      <div className="relative w-full max-w-lg rounded-2xl vexa-panel-gold p-7 sm:p-9 shadow-2xl vexa-page-enter">
        <button
          type="button"
          onClick={completeOnboarding}
          aria-label="Skip guide"
          className="absolute right-4 top-4 text-[#B7A8C6] hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div
            className={`flex h-16 w-16 items-center justify-center rounded-2xl border ${current.accent}`}
          >
            <Icon className="h-7 w-7" aria-hidden="true" />
          </div>

          <p className="mt-5 font-mono text-xs text-[#D9B978] tabular-nums">
            {String(step + 1).padStart(2, '0')} / {String(STEPS.length).padStart(2, '0')}
          </p>
          <h2 className="mt-2 font-display text-4xl font-semibold tracking-tight">
            {current.title}
          </h2>
          <p className="mt-3 max-w-[40ch] text-sm leading-relaxed vexa-text-muted">
            {current.copy}
          </p>

          {step === 0 && (
            <div className="mt-5 w-full space-y-2.5 text-left">
              <div>
                <label className="block text-[11px] font-medium vexa-text-muted mb-1">
                  Pick your username (optional)
                </label>
                <input
                  type="text"
                  value={usernameDraft}
                  onChange={(e) => setUsernameDraft(e.target.value.replace(/^@+/, ''))}
                  placeholder="e.g. cloud_star_26"
                  className="h-9 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-xs focus:border-[#D9B978] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium vexa-text-muted mb-1">
                  Pick your favourite artist or couple
                </label>
                <select
                  value={favArtistId}
                  onChange={(e) => setFavArtistId(e.target.value)}
                  className="h-9 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-2.5 text-xs focus:border-[#D9B978] focus:outline-none"
                >
                  <option value="">Choose later…</option>
                  {artists.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.country})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Progress Dots */}
          <div className="mt-7 flex items-center gap-2">
            {STEPS.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Go to step ${idx + 1}`}
                onClick={() => setStep(idx)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === step
                    ? 'w-7 bg-[#D9B978]'
                    : idx < step
                      ? 'w-2 bg-[#B98AE8]/70'
                      : 'w-2 bg-[var(--vexa-border)]'
                }`}
              />
            ))}
          </div>

          <div className="mt-8 flex w-full items-center justify-between gap-3">
            <button
              type="button"
              onClick={step === 0 ? completeOnboarding : () => setStep((s) => s - 1)}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[var(--vexa-border)] px-4 text-xs font-medium vexa-text-muted hover:text-[var(--vexa-text)] cursor-pointer"
            >
              {step === 0 ? (
                <span>Skip</span>
              ) : (
                <>
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Back</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                if (step === 0 && (usernameDraft.trim() || favArtistId)) {
                  const ok = updateProfile({
                    ...(usernameDraft.trim() ? { username: usernameDraft.trim() } : {}),
                    ...(favArtistId ? { favoriteArtistId: favArtistId } : {}),
                  });
                  if (!ok) return;
                }
                if (isLast) {
                  setStep(0);
                  completeOnboarding();
                } else {
                  setStep((s) => s + 1);
                }
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#D9B978] px-5 text-xs font-semibold text-[#17121F] hover:bg-[#EFD69F] cursor-pointer"
            >
              <span>{isLast ? 'Enter Dashboard' : 'Next'}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
