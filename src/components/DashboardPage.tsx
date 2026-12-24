import React, { useEffect, useState } from 'react';
import {
  Award,
  Users,
  Gamepad2,
  Mail,
  Heart,
  Ticket,
  ArrowRight,
  Clock,
  CheckCircle2,
  Gift,
} from 'lucide-react';
import { useVexa } from '../context/VexaContext';
import { useChristmas } from '../context/ChristmasContext';
import { VEXA_MEDIA } from '../data/platformData';
import { getLevelInfo } from '../types/vexa';
import { NomineeCard } from './NomineeCard';
import { FandomClashCard } from './FandomClashCard';

export const DashboardPage: React.FC = () => {
  const {
    user,
    wallet,
    artists,
    communities,
    missions,
    letters,
    setRoute,
    setSelectedArtistId,
    hydrateArtist,
    handleImageError,
    requestPhotoUpload,
  } = useVexa();
  const { christmasEnabled, dailyDecRemaining } = useChristmas();

  const [countdown, setCountdown] = useState('06d · 18h · 12m');
  useEffect(() => {
    const end = new Date('2026-12-31T23:59:59Z').getTime();
    const tick = () => {
      const diff = Math.max(0, end - Date.now());
      const d = Math.floor(diff / (1000 * 60 * 60 * 24));
      const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const m = Math.floor((diff / (1000 * 60)) % 60);
      setCountdown(`${String(d).padStart(2, '0')}d · ${String(h).padStart(2, '0')}h · ${String(m).padStart(2, '0')}m`);
    };
    tick();
    const id = window.setInterval(tick, 30000);
    return () => window.clearInterval(id);
  }, []);

  const levelInfo = getLevelInfo(wallet.xp);
  const featured = [
    artists.find((a) => a.name === 'JoongDunk'),
    artists.find((a) => a.name === 'PondPhuwin'),
    artists.find((a) => a.name === 'GeminiFourth'),
    artists.find((a) => a.name === 'Jungkook'),
  ].filter(Boolean) as typeof artists;

  const completedMissions = missions.filter((m) => m.claimed).length;
  const approvedLetters = letters.filter((l) => l.status === 'Approved').slice(0, 3);
  const totalTickets = wallet.freeTickets + wallet.purchasedTickets + wallet.subscriberAllowance;

  return (
    <div className="space-y-10 vexa-page-enter">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6 vexa-panel-gold rounded-2xl p-7 sm:p-9 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#D9B978]">
              2026 Awards Season · Active
            </p>
            <h1
              className="mt-2 font-display font-semibold tracking-tight leading-[1.05]"
              style={{ fontSize: 'clamp(2.25rem, 3.8vw, 3.35rem)', textWrap: 'balance' }}
            >
              Welcome back, {user?.displayName || 'Star Member'}.
            </h1>
            <p className="mt-3 text-sm leading-relaxed vexa-text-muted max-w-[46ch]">
              Step across the Awards Hall, gather with your fandom in Communities, write to
              the stars, or play inside the VEXA Arcade.
            </p>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setRoute('vote')}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#D9B978] px-5 text-sm font-semibold text-[#17121F] hover:bg-[#EFD69F] cursor-pointer whitespace-nowrap"
            >
              <Ticket className="h-4 w-4" aria-hidden="true" />
              <span>Cast Votes</span>
            </button>
            <button
              type="button"
              onClick={() => setRoute('letters')}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#E88DAF]/45 bg-[#E88DAF]/12 px-5 text-sm font-semibold text-[#E88DAF] hover:bg-[#E88DAF] hover:text-[#17121F] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              <span>Letters to the Stars</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 relative overflow-hidden rounded-2xl border border-[var(--vexa-border)] min-h-[260px]">
          <img
            src={VEXA_MEDIA.awardsHero}
            alt="VEXA 2026 Awards stage"
            className="h-full w-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#17121F]/90 via-[#17121F]/20 to-transparent"
          />
          <div className="absolute inset-x-6 bottom-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs text-[#EFD69F]">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Voting closes in</span>
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#F1EAF3] tabular-nums">
                {countdown}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRoute('awards')}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#17121F]/80 border border-[#D9B978]/45 px-3.5 text-xs font-medium text-[#EFD69F] backdrop-blur-md hover:bg-[#D9B978] hover:text-[#17121F] transition-colors cursor-pointer"
            >
              <span>All Categories</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Live Snapshot KPI Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setRoute('wallet')}
          className="vexa-panel rounded-xl p-4 text-left hover:border-[#E88DAF]/50 transition-colors cursor-pointer"
        >
          <p className="text-xs vexa-text-muted flex items-center gap-1.5">
            <Heart className="h-3.5 w-3.5 text-[#E88DAF]" aria-hidden="true" />
            <span>Hearts balance</span>
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums">
            {wallet.hearts.toLocaleString()}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setRoute('wallet')}
          className="vexa-panel rounded-xl p-4 text-left hover:border-[#D9B978]/50 transition-colors cursor-pointer"
        >
          <p className="text-xs vexa-text-muted flex items-center gap-1.5">
            <Ticket className="h-3.5 w-3.5 text-[#D9B978]" aria-hidden="true" />
            <span>Voting tickets</span>
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums">
            {totalTickets}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setRoute('missions')}
          className="vexa-panel rounded-xl p-4 text-left hover:border-[#B98AE8]/50 transition-colors cursor-pointer"
        >
          <p className="text-xs vexa-text-muted flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#B98AE8]" aria-hidden="true" />
            <span>Daily missions</span>
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums">
            {completedMissions} / {missions.length}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setRoute('arcade')}
          className="vexa-panel rounded-xl p-4 text-left hover:border-[#B98AE8]/50 transition-colors cursor-pointer"
        >
          <p className="text-xs vexa-text-muted">Level {levelInfo.level} · {levelInfo.title}</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums">
            {wallet.xp} XP
          </p>
        </button>
      </section>

      {/* Seasonal Winter Premiere Banner (toggleable) */}
      {christmasEnabled && (
        <section className="rounded-2xl border border-[#D9B978]/45 bg-gradient-to-r from-[#174C3A]/85 via-[#17121F]/90 to-[#9D3448]/70 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 shadow-xl">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="h-11 w-11 rounded-xl bg-[#D9B978]/20 border border-[#D9B978]/50 flex items-center justify-center shrink-0">
              <Gift className="h-5 w-5 text-[#EFD69F]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#EFD69F]">
                Limited Edition · Winter Premiere
              </p>
              <h2 className="mt-0.5 font-display text-2xl font-semibold text-[#F1EAF3]">
                A Season of Stars is open
              </h2>
              <p className="mt-1 text-xs text-[#E9E3DC]/85">
                {dailyDecRemaining} of 14 free daily decorations left today · Visit the 12-day Advent Calendar, 200 shared artist trees, and the 1-Day Tree Challenge.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setRoute('winter')}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#D9B978] px-4 text-xs font-semibold text-[#17121F] hover:bg-[#EFD69F] cursor-pointer whitespace-nowrap"
          >
            <span>Enter Winter Premiere</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </section>
      )}

      {/* The Three Worlds of VEXA */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <button
          type="button"
          onClick={() => setRoute('awards')}
          className="group vexa-panel rounded-2xl p-6 text-left hover:border-[#D9B978]/55 transition-colors cursor-pointer"
        >
          <Award className="h-6 w-6 text-[#D9B978]" aria-hidden="true" />
          <h2 className="mt-4 font-display text-2xl font-semibold">The Awards</h2>
          <p className="mt-1.5 text-xs leading-relaxed vexa-text-muted">
            200 nominees across 6 Asian regions, audited voting tickets, and The Million Vote Moment.
          </p>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#D9B978]">
            <span>Explore nominees</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => setRoute('communities')}
          className="group vexa-panel rounded-2xl p-6 text-left hover:border-[#E88DAF]/55 transition-colors cursor-pointer"
        >
          <Users className="h-6 w-6 text-[#E88DAF]" aria-hidden="true" />
          <h2 className="mt-4 font-display text-2xl font-semibold">The Community</h2>
          <p className="mt-1.5 text-xs leading-relaxed vexa-text-muted">
            Verified fan sanctuaries, collective group packages, and Letters to the Stars.
          </p>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#E88DAF]">
            <span>Meet your fandom</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => setRoute('arcade')}
          className="group vexa-panel rounded-2xl p-6 text-left hover:border-[#B98AE8]/55 transition-colors cursor-pointer"
        >
          <Gamepad2 className="h-6 w-6 text-[#B98AE8]" aria-hidden="true" />
          <h2 className="mt-4 font-display text-2xl font-semibold">The Arcade</h2>
          <p className="mt-1.5 text-xs leading-relaxed vexa-text-muted">
            Six mini-games, daily free spin, collectible artist card sets, XP levels, and streaks.
          </p>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#B98AE8]">
            <span>Enter arcade</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </button>
      </section>

      {/* 1v1 Fandom Clash: Default JoongDunk vs. PondPhuwin */}
      <FandomClashCard />

      {/* Featured Nominees */}
      <section>
        <div className="flex items-baseline justify-between gap-4 mb-5">
          <div>
            <h2 className="font-display text-3xl font-semibold">Featured Nominees</h2>
            <p className="text-xs vexa-text-muted mt-1">
              Real Wikipedia portraits hydrated &amp; cached automatically
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRoute('discover')}
            className="text-xs font-semibold text-[#D9B978] hover:underline cursor-pointer whitespace-nowrap"
          >
            Browse all 200 →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {featured.map((artist, idx) => (
            <NomineeCard
              key={artist.id}
              artist={artist}
              displayRank={idx + 1}
              onVisible={(id) => void hydrateArtist(id)}
              onQuickVote={() => {
                setSelectedArtistId(artist.id);
              }}
              onOpenDetail={(a) => setSelectedArtistId(a.id)}
              onRequestUpload={requestPhotoUpload}
              onImageError={handleImageError}
            />
          ))}
        </div>
      </section>

      {/* Communities & Recent Letters */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 vexa-panel rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-2xl font-semibold">Featured Communities</h2>
            <button
              type="button"
              onClick={() => setRoute('communities')}
              className="text-xs font-medium text-[#E88DAF] hover:underline cursor-pointer"
            >
              View all
            </button>
          </div>
          <div className="divide-y divide-[var(--vexa-border)]">
            {communities.slice(0, 4).map((c) => (
              <div key={c.id} className="py-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{c.name}</p>
                  <p className="text-xs vexa-text-muted truncate">
                    {c.artistName} · {c.memberCount.toLocaleString()} members
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRoute('communities')}
                  className="text-xs font-medium text-[#D9B978] hover:underline cursor-pointer whitespace-nowrap"
                >
                  Open
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 vexa-panel rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-2xl font-semibold">Letters to the Stars</h2>
            <button
              type="button"
              onClick={() => setRoute('letters')}
              className="text-xs font-medium text-[#D9B978] hover:underline cursor-pointer"
            >
              Open pavilion
            </button>
          </div>
          <div className="space-y-3">
            {approvedLetters.map((l) => (
              <div
                key={l.id}
                className="rounded-xl bg-[var(--vexa-surface)] p-3.5 border border-[var(--vexa-border)]"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] vexa-text-muted">
                  <span className="font-medium text-[#D9B978]">To {l.artistName}</span>
                  <span>{l.createdAt}</span>
                </div>
                <p className="mt-1 font-display text-lg font-semibold leading-snug">{l.title}</p>
                <p className="mt-1 text-xs vexa-text-muted line-clamp-2">{l.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Announcements */}
      <section className="vexa-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#B98AE8]">Official Announcement</p>
          <p className="mt-1 text-sm">
            Subscriber status: <strong>{user?.isSubscriber ? 'VEXA Patron (Sandbox Active)' : 'Standard Member'}</strong> ·
            Portrait uploads are reviewed before awarding +3 Hearts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRoute('profile')}
          className="text-xs font-semibold text-[#D9B978] hover:underline cursor-pointer whitespace-nowrap"
        >
          Manage Membership →
        </button>
      </section>
    </div>
  );
};
