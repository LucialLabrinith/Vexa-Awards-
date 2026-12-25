import React, { useEffect, useState } from 'react';
import {
  Heart,
  Ticket,
  Sparkles,
  Share2,
  CheckCircle2,
  ShieldCheck,
  Wallet,
  Flame,
  Clock,
  X,
} from 'lucide-react';
import { useVexa } from '../context/VexaContext';
import type { CurrencyKey } from '../types/vexa';
import { VexaMascotAvatar } from './VexaMascots';
import {
  formatCountdownHms,
  getMsUntilNextUtcMidnight,
  getUtcDateStr,
} from '../utils/dailyStreak';

export const MissionsPage: React.FC = () => {
  const {
    missions,
    streakDays,
    checkInStreakDays,
    lastCheckInDate,
    lastShareDate,
    streakResetNotice,
    dismissStreakResetNotice,
    evaluateStreaksNow,
    performDailyCheckIn,
    claimMission,
    performDailyShare,
    wallet,
  } = useVexa();

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  useEffect(() => {
    evaluateStreaksNow();
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const todayIso = getUtcDateStr(new Date(nowMs));
  const checkedInToday = lastCheckInDate === todayIso;
  const sharedToday = lastShareDate === todayIso;
  const nextUnlockHms = formatCountdownHms(getMsUntilNextUtcMidnight(new Date(nowMs)));

  const streakTier =
    streakDays >= 11
      ? 'Day 11 Mystery Gift (10–200 ❤️)!'
      : streakDays >= 6
        ? '+10 Hearts / share'
        : '+3 Hearts / share';

  return (
    <div className="space-y-8 vexa-page-enter">
      {streakResetNotice && (
        <div
          role="status"
          className="rounded-2xl border border-[#E88DAF]/60 bg-[#2A1728]/90 p-4 flex items-center justify-between gap-4 shadow-lg"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <VexaMascotAvatar id="rose" size="sm" animate />
            <p className="text-xs sm:text-sm font-medium text-[#FBD3E2]">
              {streakResetNotice}
            </p>
          </div>
          <button
            type="button"
            onClick={dismissStreakResetNotice}
            aria-label="Dismiss notice"
            className="h-7 w-7 shrink-0 rounded-lg border border-[#E88DAF]/40 flex items-center justify-center text-[#FBD3E2] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <section className="vexa-panel-gold rounded-2xl p-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <VexaMascotAvatar id="orchid" size="md" className="hidden sm:block mt-1" />
          <div>
            <p className="text-xs font-medium text-[#E88DAF]">Daily Rewards &amp; Missions</p>
            <h1 className="mt-1 font-display text-4xl font-semibold">Earn Hearts Every Day</h1>
            <p className="mt-2 max-w-[56ch] text-sm vexa-text-muted">
              First sign-up grants <strong>10 Tickets · 15 Hearts · 3 Puffs</strong>. Daily check-in awards <strong>+3 Hearts</strong> (once per calendar day — missing a day resets your streak to Day 1!). Sharing grants <strong>+3 Hearts</strong> (Days 1–5), <strong>+10 Hearts</strong> (Days 6–10), and on <strong>Day 11 a Mystery Gift</strong> (10–200 Hearts + 2 Tickets)!
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div>
            <p className="text-xs vexa-text-muted flex items-center gap-1">
              <Flame className="h-3.5 w-3.5 text-[#E88DAF]" aria-hidden="true" />
              <span>Share streak</span>
            </p>
            <p className="mt-1 font-mono text-3xl font-semibold text-[#D9B978] tabular-nums">
              Day {streakDays}
            </p>
            <p className="text-[11px] vexa-text-muted">
              {streakTier} · Check-in: Day {checkInStreakDays}
            </p>
          </div>
          <button
            type="button"
            onClick={performDailyCheckIn}
            disabled={checkedInToday}
            className={`inline-flex h-11 items-center gap-2 rounded-xl px-4 text-xs font-semibold whitespace-nowrap ${
              checkedInToday
                ? 'border border-[#D9B978]/40 text-[#D9B978] cursor-not-allowed opacity-90'
                : 'bg-[#D9B978] text-[#17121F] hover:bg-[#EFD69F] cursor-pointer'
            }`}
          >
            {checkedInToday ? (
              <Clock className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Heart className="h-4 w-4" aria-hidden="true" />
            )}
            <span className="font-mono tabular-nums">
              {checkedInToday
                ? `Next reward unlocks in ${nextUnlockHms}`
                : 'Daily Check-In (+3 ❤️)'}
            </span>
          </button>
          <button
            type="button"
            onClick={performDailyShare}
            disabled={sharedToday}
            className={`inline-flex h-11 items-center gap-2 rounded-xl px-5 text-xs font-semibold whitespace-nowrap ${
              sharedToday
                ? 'border border-[#E88DAF]/45 text-[#E88DAF] cursor-not-allowed opacity-90'
                : 'bg-[#E88DAF] text-[#17121F] hover:opacity-90 cursor-pointer'
            }`}
          >
            {sharedToday ? (
              <Clock className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Share2 className="h-4 w-4" aria-hidden="true" />
            )}
            <span className="font-mono tabular-nums">
              {sharedToday ? `Share unlocks in ${nextUnlockHms}` : 'Log Daily Share'}
            </span>
          </button>
        </div>
      </section>

      {/* Streak Track Days 1–11 */}
      <section className="vexa-panel rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-2xl font-semibold">11-Day Share Progression</h2>
          <span className="text-xs font-mono text-[#D9B978] tabular-nums">
            Hearts: {wallet.hearts} ❤️
          </span>
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-11 gap-2">
          {Array.from({ length: 11 }, (_, i) => {
            const day = i + 1;
            const done = day <= streakDays;
            const reward = day === 11 ? '🎁 10-200' : day >= 6 ? '+10' : '+3';
            return (
              <div
                key={day}
                className={`rounded-xl border p-2.5 text-center ${
                  done
                    ? 'border-[#D9B978] bg-[#D9B978]/15'
                    : 'border-[var(--vexa-border)] bg-[var(--vexa-surface)]'
                }`}
              >
                <p className="text-[10px] vexa-text-muted">Day {day}</p>
                <p className={`mt-1 font-mono text-xs font-semibold ${done ? 'text-[#D9B978]' : ''}`}>
                  {reward}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Mission Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {missions.map((m) => {
          const pct = Math.min(100, Math.round((m.progress / m.goal) * 100));
          const ready = m.progress >= m.goal && !m.claimed;
          return (
            <article key={m.id} className="vexa-panel vexa-holo-border rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#B98AE8] capitalize">{m.kind} mission</span>
                  <span className="font-mono text-[#D9B978] tabular-nums">
                    +{m.rewardHearts} ❤️ · +{m.rewardXp} XP
                  </span>
                </div>
                <h3 className="mt-2 font-display text-2xl font-semibold">{m.title}</h3>
                <p className="mt-1 text-xs vexa-text-muted">{m.description}</p>
                <div className="mt-4 h-1.5 w-full rounded-full bg-[var(--vexa-surface)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#D9B978] to-[#E88DAF]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[11px] font-mono vexa-text-muted tabular-nums">
                  {m.progress} / {m.goal} complete
                </p>
              </div>
              <button
                type="button"
                disabled={!ready}
                onClick={() => claimMission(m.id)}
                className={`h-10 w-full rounded-lg text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 ${
                  m.claimed
                    ? 'bg-[var(--vexa-surface)] text-[#D9B978] cursor-default'
                    : ready
                      ? 'bg-[#D9B978] text-[#17121F] hover:bg-[#EFD69F] cursor-pointer'
                      : 'border border-[var(--vexa-border)] vexa-text-muted cursor-not-allowed'
                }`}
              >
                {m.claimed && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
                <span>{m.claimed ? 'Claimed' : ready ? 'Claim Reward' : 'In Progress'}</span>
              </button>
            </article>
          );
        })}
      </section>
    </div>
  );
};

const CURRENCY_META: Array<{
  key: CurrencyKey;
  label: string;
  desc: string;
  color: string;
}> = [
  {
    key: 'hearts',
    label: 'Hearts',
    desc: 'Earned via daily logins, sharing streaks, missions, Arcade caps, and approved portraits. Never silently converted into official votes.',
    color: 'text-[#E88DAF] border-[#E88DAF]/40',
  },
  {
    key: 'freeTickets',
    label: 'Free Voting Tickets',
    desc: 'Earned through approved platform activities and onboarding rewards. Audited separately from paid votes.',
    color: 'text-[#D9B978] border-[#D9B978]/40',
  },
  {
    key: 'purchasedTickets',
    label: 'Purchased Voting Tickets',
    desc: 'Proposed $1/ticket unit tracked in its own audited balance. Processed via Razorpay once merchant credentials are configured.',
    color: 'text-[#B98AE8] border-[#B98AE8]/40',
  },
  {
    key: 'subscriberAllowance',
    label: 'Subscriber Allowance',
    desc: 'Daily verified Patron voting tickets granted under published $10/month membership rules.',
    color: 'text-[#EFD69F] border-[#D9B978]/40',
  },
  {
    key: 'promoRewards',
    label: 'Promotional Rewards',
    desc: 'Bonus campaign tickets granted via special events or community packages with explicit expiration.',
    color: 'text-[#E88DAF] border-[#E88DAF]/40',
  },
  {
    key: 'puffs',
    label: 'Puffs (Configurable)',
    desc: 'Separate proposed community/boost currency whose exact utility and conversion rules remain administrator-configurable.',
    color: 'text-[#B98AE8] border-[#B98AE8]/40',
  },
];

export const WalletPage: React.FC = () => {
  const { wallet, walletTx, openCheckout, convertTicketsToHearts } = useVexa();
  const maxBundles = Math.floor(wallet.freeTickets / 10);

  return (
    <div className="space-y-8 vexa-page-enter">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#D9B978] inline-flex items-center gap-1.5">
            <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
            <span>3D Rewards Wallet</span>
          </p>
          <h1 className="mt-1 font-display text-4xl font-semibold">Separate Currency Vault</h1>
          <p className="mt-1 text-xs vexa-text-muted">
            Hearts are Votes (1 ❤️ = 1 Vote). Convert 10 Free Tickets into 1 Heart anytime below.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCheckout('6_tickets')}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#D9B978] px-4 text-xs font-semibold text-[#17121F] hover:bg-[#EFD69F] cursor-pointer whitespace-nowrap"
        >
          <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Buy Power Tickets</span>
        </button>
      </header>

      {/* 10 Tickets = 1 Heart Converter */}
      <section className="vexa-panel-gold rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#EFD69F]">Ticket → Heart Exchange (10 Tickets = 1 Heart)</p>
          <p className="text-xs vexa-text-muted mt-0.5">
            Available Free Tickets: <strong className="font-mono text-[#D9B978]">{wallet.freeTickets}</strong> · You can exchange up to <strong className="font-mono text-[#E88DAF]">{maxBundles} ❤️</strong> right now.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={maxBundles < 1}
            onClick={() => convertTicketsToHearts(1)}
            className="h-10 rounded-xl bg-[#E88DAF] px-4 text-xs font-semibold text-[#17121F] hover:opacity-90 disabled:opacity-40 cursor-pointer whitespace-nowrap"
          >
            Convert 10 → 1 ❤️
          </button>
          {maxBundles >= 5 && (
            <button
              type="button"
              onClick={() => convertTicketsToHearts(5)}
              className="h-10 rounded-xl border border-[#D9B978] px-4 text-xs font-semibold text-[#D9B978] hover:bg-[#D9B978] hover:text-[#17121F] cursor-pointer whitespace-nowrap"
            >
              Convert 50 → 5 ❤️
            </button>
          )}
        </div>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {CURRENCY_META.map((c) => (
          <div
            key={c.key}
            className={`vexa-panel rounded-2xl p-6 border ${c.color.split(' ')[1]} flex flex-col justify-between gap-4`}
          >
            <div>
              <p className={`text-xs font-semibold ${c.color.split(' ')[0]}`}>{c.label}</p>
              <p className="mt-2 font-mono text-4xl font-semibold tabular-nums">
                {wallet[c.key].toLocaleString()}
              </p>
            </div>
            <p className="text-xs leading-relaxed vexa-text-muted">{c.desc}</p>
          </div>
        ))}
      </section>

      {/* Transaction History */}
      <section className="vexa-panel rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-2xl font-semibold">Transaction Ledger</h2>
          <span className="inline-flex items-center gap-1 text-xs vexa-text-muted">
            <ShieldCheck className="h-3.5 w-3.5 text-[#D9B978]" aria-hidden="true" />
            <span>Audited locally</span>
          </span>
        </div>

        <div className="divide-y divide-[var(--vexa-border)] max-h-[380px] overflow-y-auto pr-1">
          {walletTx.map((tx) => (
            <div key={tx.id} className="py-3 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">{tx.label}</p>
                <p className="text-[11px] vexa-text-muted truncate">
                  {tx.source} · {tx.currency} · {tx.createdAt}
                </p>
              </div>
              <span
                className={`font-mono text-sm font-semibold tabular-nums shrink-0 ${
                  tx.amount >= 0 ? 'text-[#D9B978]' : 'text-[#E88DAF]'
                }`}
              >
                {tx.amount >= 0 ? `+${tx.amount}` : tx.amount}
              </span>
            </div>
          ))}
        </div>
      </section>

      <div className="vexa-panel rounded-xl p-4 flex items-center gap-3 text-xs vexa-text-muted">
        <Sparkles className="h-4 w-4 shrink-0 text-[#B98AE8]" aria-hidden="true" />
        <span>
          XP ({wallet.xp} total) tracks Arcade gaming progression separately and grants titles and cosmetic frames without altering official award vote counts.
        </span>
      </div>
    </div>
  );
};
