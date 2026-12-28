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
  Lock,
} from 'lucide-react';
import { useVexa } from '../context/VexaContext';
import { useChristmas } from '../context/ChristmasContext';
import { VEXA_MEDIA } from '../catalog/platformData';
import { getLevelInfo } from '../types/vexa';
import { FramedVoteButton } from './FramedVoteButton';
import { VexaMascotAvatar, VEXA_MASCOTS } from './VexaMascots';
import { formatCountdownHms, getMsUntilNextUtcMidnight, getUtcDateStr } from '../utils/dailyStreak';

export const DashboardPage: React.FC = () => {
  const {
    user,
    wallet,
    communities,
    missions,
    letters,
    isLettersRevealed,
    letterRevealDate,
    lastCheckInDate,
    performDailyCheckIn,
    setRoute,
    artists,
    seasonConfig,
  } = useVexa();
  const { christmasEnabled, dailyDecRemaining } = useChristmas();

  const [countdown, setCountdown] = useState('31d · 00h · 00m');
  const [nextCheckInHms, setNextCheckInHms] = useState(() =>
    formatCountdownHms(getMsUntilNextUtcMidnight())
  );
  useEffect(() => {
    const end = Date.parse(seasonConfig.seasonEndDate || '2027-01-24T23:59:59Z');
    const tick = () => {
      const diff = Math.max(0, end - Date.now());
      const d = Math.floor(diff / (1000 * 60 * 60 * 24));
      const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const m = Math.floor((diff / (1000 * 60)) % 60);
      setCountdown(`${String(d).padStart(2, '0')}d · ${String(h).padStart(2, '0')}h · ${String(m).padStart(2, '0')}m`);
      setNextCheckInHms(formatCountdownHms(getMsUntilNextUtcMidnight()));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [seasonConfig.seasonEndDate]);

  const levelInfo = getLevelInfo(wallet.xp);

  const completedMissions = missions.filter((m) => m.claimed).length;
  const approvedLetters = letters.filter((l) => l.status === 'Approved').slice(0, 3);
  const totalTickets = wallet.freeTickets + wallet.purchasedTickets + wallet.subscriberAllowance;
  const checkedInToday = lastCheckInDate === getUtcDateStr();

  return (
    <div className="space-y-10 vexa-page-enter">
      {/* Top Framed Awards Stage Banner ("Voting closes in" shifted to top) + Equal-Level Framed Buttons */}
      <section className="space-y-4">
        <div className="rounded-2xl p-[4px] border border-[#D9B978]/75 bg-gradient-to-br from-[#EFD69F]/40 via-[#221630] to-[#D9B978]/50 shadow-[0_14px_38px_rgba(0,0,0,0.5)]">
          <div className="relative overflow-hidden rounded-[12px] border border-[#D9B978]/50 min-h-[250px] sm:min-h-[290px] lg:min-h-[320px] flex flex-col justify-between p-5 sm:p-8 lg:p-10">
            <img
              src={VEXA_MEDIA.awardsHero}
              alt="VEXA 2026 Awards stage"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#120C1A]/94 via-[#120C1A]/58 to-[#120C1A]/42"
            />
            <div
              aria-hidden="true"
              className="vexa-light-ray pointer-events-none absolute -inset-y-12 left-0 w-1/3"
            />

            {/* Corner gold filigree frames around text overlay */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-3 left-3 h-5 w-5 border-t-2 border-l-2 border-[#EFD69F]/80"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-3 right-3 h-5 w-5 border-t-2 border-r-2 border-[#EFD69F]/80"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-3 left-3 h-5 w-5 border-b-2 border-l-2 border-[#EFD69F]/80"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-3 right-3 h-5 w-5 border-b-2 border-r-2 border-[#EFD69F]/80"
            />

            {/* Framed Header Words with Aurelia Host Mascot */}
            <div className="relative z-10 max-w-2xl rounded-xl border border-[#D9B978]/40 bg-[#17121F]/70 backdrop-blur-sm p-4 sm:p-5 flex items-start gap-3.5 sm:gap-4">
              <VexaMascotAvatar id="gold" size="md" className="hidden sm:block mt-0.5" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#EFD69F]">
                  VEXA 100 Awards · 2026 Season
                </p>
                <h1
                  className="mt-1 font-display font-semibold tracking-tight leading-[1.06] text-[#F7F1FA]"
                  style={{ fontSize: 'clamp(1.85rem, 3.8vw, 3.25rem)', textWrap: 'balance' }}
                >
                  Welcome back, {user?.displayName || 'Star Member'}.
                </h1>
                <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#E9E3DC]/90 max-w-[52ch]">
                  Step across the Awards Hall, gather in fandom Communities, hang sealed letters inside each star&apos;s tree, or play in the Arcade.
                </p>
              </div>
            </div>

            {/* Framed Countdown Bar */}
            <div className="relative z-10 mt-5 flex flex-wrap items-end justify-between gap-4">
              <div className="rounded-xl border border-[#D9B978]/55 bg-[#17121F]/78 backdrop-blur-md px-4 py-2.5 sm:px-5 sm:py-3">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#EFD69F]">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Voting closes in</span>
                </p>
                <p className="mt-0.5 font-mono text-xl sm:text-2xl font-semibold text-[#F7F1FA] tabular-nums">
                  {countdown}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={performDailyCheckIn}
                  disabled={checkedInToday}
                  className={`inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
                    checkedInToday
                      ? 'bg-[#17121F]/85 border border-[#D9B978]/40 text-[#EFD69F]/80 cursor-default'
                      : 'bg-[#E88DAF] text-[#17121F] hover:opacity-90 cursor-pointer'
                  }`}
                >
                  <Heart className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="font-mono tabular-nums">
                    {checkedInToday ? `Unlocks in ${nextCheckInHms}` : 'Daily Check-In (+3 ❤️)'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setRoute('awards')}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#17121F]/85 border border-[#D9B978]/60 px-4 text-xs font-semibold text-[#EFD69F] backdrop-blur-md hover:bg-[#D9B978] hover:text-[#17121F] transition-colors cursor-pointer"
                >
                  <span>All Categories</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Equal-level Framed Action Buttons: Vote & Decorate */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
          <FramedVoteButton
            label="Vote"
            subtitle="Cast your ballot · Featured nominees"
            icon="vote"
            onClick={() => setRoute('vote')}
          />
          <FramedVoteButton
            label="Decorate"
            subtitle="Communal artist trees & sealed letters"
            icon="tree"
            onClick={() => setRoute('winter')}
          />
        </div>

        {/* Original VEXA 100 Star Mascot Companions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {([
            { id: 'gold' as const, action: 'Vote Now', route: 'vote' as const },
            { id: 'orchid' as const, action: 'Open Letters', route: 'letters' as const },
            { id: 'rose' as const, action: 'Daily Missions', route: 'missions' as const },
          ]).map((item) => {
            const m = VEXA_MASCOTS[item.id];
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setRoute(item.route)}
                className="vexa-panel vexa-holo-border vexa-press rounded-2xl p-4 flex items-center gap-3.5 text-left cursor-pointer"
              >
                <VexaMascotAvatar id={m.id} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold truncate" style={{ color: m.accent }}>
                    {m.name} · {m.role}
                  </p>
                  <p className="mt-0.5 text-[11px] vexa-text-muted line-clamp-2 leading-snug">
                    {m.greeting}
                  </p>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 vexa-text-muted" aria-hidden="true" />
              </button>
            );
          })}
        </div>

        {/* Community Milestones */}
        {(() => {
          const totalVotesCast = artists.reduce(
            (sum, a) =>
              sum + (a.free_votes || 0) + (a.paid_votes || 0) + (a.subscriber_votes || 0) + (a.promo_votes || 0),
            0
          );
          const sealedLettersCount = letters.filter((l) => l.status !== 'Draft' && l.status !== 'Removed' && l.status !== 'Rejected').length;
          const milestones = [
            { label: 'Total Season Votes', value: totalVotesCast, goal: Math.max(1000, Math.ceil((totalVotesCast + 1) / 1000) * 1000), color: 'from-[#D9B978] to-[#EFD69F]' },
            { label: 'Letters Sealed Under Trees', value: sealedLettersCount, goal: Math.max(50, Math.ceil((sealedLettersCount + 1) / 50) * 50), color: 'from-[#B98AE8] to-[#D9B978]' },
            { label: 'Missions Completed', value: completedMissions, goal: Math.max(1, missions.length), color: 'from-[#E88DAF] to-[#B98AE8]' },
          ];
          return (
            <div className="vexa-panel rounded-2xl p-5 grid grid-cols-1 md:grid-cols-3 gap-5">
              {milestones.map((ms) => {
                const pct = Math.min(100, Math.round((ms.value / ms.goal) * 100));
                return (
                  <div key={ms.label} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="vexa-text-muted font-medium">{ms.label}</span>
                      <span className="font-mono font-semibold text-[#D9B978] tabular-nums">
                        {ms.value.toLocaleString()} / {ms.goal.toLocaleString()}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[var(--vexa-surface)] overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${ms.color} transition-all duration-500`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()}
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
                {dailyDecRemaining} of 14 free daily decorations left today · Visit the 12-day Advent Calendar, {artists.length} shared artist trees, and the 1-Day Tree Challenge.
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
            {artists.length} nominees across 6 Asian regions, audited voting tickets, and The Million Vote Moment.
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
                <p className="mt-1 font-display text-lg font-semibold leading-snug">
                  {isLettersRevealed ? l.title : '🔒 Sealed Fan Letter'}
                </p>
                {isLettersRevealed ? (
                  <p className="mt-1 text-xs vexa-text-muted line-clamp-2">{l.body}</p>
                ) : (
                  <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] italic text-[#EFD69F]/85">
                    <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>
                      Sealed inside {l.artistName}&apos;s tree · Opens{' '}
                      {new Date(letterRevealDate).toLocaleDateString()}
                    </span>
                  </p>
                )}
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
