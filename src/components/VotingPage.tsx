import React, { useMemo, useState } from 'react';
import { Ticket, ShieldCheck, Zap, Clock, CheckCircle2 } from 'lucide-react';
import { useVexa } from '../context/VexaContext';
import { SPECIAL_EVENT } from '../data/platformData';
import { COUNTRY_FLAGS } from '../types/vexa';
import { FandomClashCard } from './FandomClashCard';

export const VotingPage: React.FC = () => {
  const {
    artists,
    categories,
    activeCategoryFilter,
    wallet,
    castVote,
    voteHistory,
    specialEventVotes,
    purchaseSandboxTickets,
    user,
    grantPromoVotesToSpecialWinner,
  } = useVexa();

  const [mode, setMode] = useState<'standard' | 'special'>('standard');
  const activeCategories = categories.filter((c) => c.campaignStatus === 'Active');
  const [catId, setCatId] = useState<string>(
    activeCategoryFilter && activeCategories.some((c) => c.id === activeCategoryFilter)
      ? activeCategoryFilter
      : activeCategories[0]?.id || 'fav-couple'
  );
  const [artistId, setArtistId] = useState<string>('couple-3');
  const [ticketType, setTicketType] = useState<'free' | 'purchased' | 'subscriber' | 'promo'>('free');
  const [qty, setQty] = useState<number>(1);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const currentCat = categories.find((c) => c.id === catId) || categories[0];

  const eligibleNominees = useMemo(() => {
    if (mode === 'special') return artists.slice(0, 60);
    if (!currentCat) return artists;
    if (currentCat.filter === 'couple') return artists.filter((a) => a.is_couple);
    if (currentCat.filter === 'group') return artists.filter((a) => a.is_group);
    if (currentCat.filter === 'actor')
      return artists.filter((a) => !a.is_couple && !a.is_group && /actor/i.test(a.category));
    if (currentCat.filter === 'actress')
      return artists.filter((a) => !a.is_couple && !a.is_group && /actress/i.test(a.category));
    if (currentCat.filter === 'solo')
      return artists.filter((a) => !a.is_couple && !a.is_group);
    return artists;
  }, [artists, currentCat, mode]);

  const selectedArtist =
    artists.find((a) => a.id === artistId) || eligibleNominees[0] || artists[0];

  const balanceFor = (t: typeof ticketType) => {
    if (t === 'free') return wallet.freeTickets;
    if (t === 'purchased') return wallet.purchasedTickets;
    if (t === 'subscriber') return wallet.subscriberAllowance;
    return wallet.promoRewards;
  };

  const specialLeaders = useMemo(() => {
    return Object.entries(specialEventVotes)
      .map(([id, votes]) => ({
        artist: artists.find((a) => a.id === id),
        votes,
      }))
      .filter((x) => x.artist)
      .sort((a, b) => b.votes - a.votes)
      .slice(0, 10);
  }, [artists, specialEventVotes]);

  const handleConfirmVote = () => {
    const ok = castVote({
      artistId: selectedArtist.id,
      categoryId: mode === 'special' ? SPECIAL_EVENT.id : currentCat.id,
      categoryName: mode === 'special' ? SPECIAL_EVENT.title : currentCat.title,
      ticketType,
      amount: qty,
      isSpecialEvent: mode === 'special',
    });
    if (ok) {
      setConfirmOpen(false);
    }
  };

  return (
    <div className="space-y-8 vexa-page-enter">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#D9B978]">Audited Voting Booth</p>
          <h1 className="mt-1 font-display text-4xl font-semibold">Cast Your Votes</h1>
          <p className="mt-1 text-xs vexa-text-muted">
            Free, purchased, subscriber, and promotional event votes are recorded separately for transparency.
          </p>
        </div>
        <div className="inline-flex gap-1 p-1 rounded-xl bg-[var(--vexa-surface)] border border-[var(--vexa-border)] w-fit">
          <button
            type="button"
            onClick={() => setMode('standard')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              mode === 'standard' ? 'bg-[#D9B978] text-[#17121F]' : 'vexa-text-muted'
            }`}
          >
            Standard Campaigns
          </button>
          <button
            type="button"
            onClick={() => setMode('special')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              mode === 'special' ? 'bg-[#B98AE8] text-[#17121F]' : 'vexa-text-muted'
            }`}
          >
            The Million Vote Moment
          </button>
        </div>
      </header>

      {/* Special Event Banner */}
      {mode === 'special' && (
        <section className="vexa-panel-gold rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B98AE8]">
              <Zap className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Special Voting Event · Separate Ledger</span>
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold">
              {SPECIAL_EVENT.title}
            </h2>
            <p className="mt-1.5 text-sm text-[#D9B978]">{SPECIAL_EVENT.subtitle}</p>
            <p className="mt-2 max-w-[64ch] text-xs vexa-text-muted">{SPECIAL_EVENT.rules}</p>
          </div>
          <div className="shrink-0 space-y-2 text-left lg:text-right">
            <p className="inline-flex items-center gap-1.5 text-xs vexa-text-muted">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Event Day Window</span>
            </p>
            <p className="font-mono text-xl font-semibold text-[#D9B978] tabular-nums">
              1,000,000 Promo Votes
            </p>
            {user?.role === 'admin' && (
              <button
                type="button"
                onClick={grantPromoVotesToSpecialWinner}
                className="h-9 rounded-lg border border-[#D9B978]/50 px-3 text-xs font-semibold text-[#D9B978] hover:bg-[#D9B978] hover:text-[#17121F] cursor-pointer"
              >
                Admin: Award Winner
              </button>
            )}
          </div>
        </section>
      )}

      {/* 1v1 Fandom Clash: Default JoongDunk vs. PondPhuwin */}
      <FandomClashCard />

      {/* Voting Form + Balances */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 vexa-panel rounded-2xl p-6 space-y-5">
          {mode === 'standard' && (
            <div>
              <label className="block text-xs font-medium vexa-text-muted mb-1.5">
                Award category (30-day active campaign)
              </label>
              <select
                value={catId}
                onChange={(e) => {
                  const next = e.target.value;
                  setCatId(next);
                  const foundCat = categories.find((c) => c.id === next);
                  if (foundCat?.filter === 'couple') setArtistId('couple-3');
                  else if (foundCat?.filter === 'group') setArtistId('solo-97');
                  else setArtistId('solo-43');
                }}
                className="h-11 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-sm focus:border-[#D9B978] focus:outline-none"
              >
                {activeCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium vexa-text-muted mb-1.5">
              Select nominee
            </label>
            <select
              value={selectedArtist?.id || ''}
              onChange={(e) => setArtistId(e.target.value)}
              className="h-11 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-sm focus:border-[#D9B978] focus:outline-none"
            >
              {eligibleNominees.map((a) => (
                <option key={a.id} value={a.id}>
                  {COUNTRY_FLAGS[a.country]} {a.name} — {a.country} ({a.category})
                </option>
              ))}
            </select>
          </div>

          <div>
            <p className="text-xs font-medium vexa-text-muted mb-2">
              Ticket source (balances remain strictly separate)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(
                [
                  { id: 'free', label: 'Free Tickets', bal: wallet.freeTickets, color: 'text-[#D9B978]' },
                  { id: 'purchased', label: 'Paid Tickets', bal: wallet.purchasedTickets, color: 'text-[#B98AE8]' },
                  { id: 'subscriber', label: 'Subscriber', bal: wallet.subscriberAllowance, color: 'text-[#E88DAF]' },
                  { id: 'promo', label: 'Promo Bonus', bal: wallet.promoRewards, color: 'text-[#D9B978]' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTicketType(opt.id)}
                  className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                    ticketType === opt.id
                      ? 'border-[#D9B978] bg-[#D9B978]/12'
                      : 'border-[var(--vexa-border)] hover:bg-[var(--vexa-surface)]'
                  }`}
                >
                  <p className="text-[11px] vexa-text-muted">{opt.label}</p>
                  <p className={`mt-1 font-mono text-lg font-semibold tabular-nums ${opt.color}`}>
                    {opt.bal}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <label className="block text-xs font-medium vexa-text-muted mb-1.5">
                Number of votes
              </label>
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="h-10 w-10 rounded-lg border border-[var(--vexa-border)] font-mono cursor-pointer"
                >
                  -
                </button>
                <span className="w-12 text-center font-mono text-lg font-semibold tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(Math.max(1, balanceFor(ticketType)), q + 1))}
                  className="h-10 w-10 rounded-lg border border-[var(--vexa-border)] font-mono cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              disabled={balanceFor(ticketType) < qty}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#D9B978] px-6 text-sm font-semibold text-[#17121F] hover:bg-[#EFD69F] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              <Ticket className="h-4 w-4" aria-hidden="true" />
              <span>Review &amp; Cast {qty} Vote{qty > 1 ? 's' : ''}</span>
            </button>
          </div>

          <div className="rounded-xl bg-[var(--vexa-surface)] p-4 border border-[var(--vexa-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs">
              <p className="font-semibold">Need more tickets? Proposed price: $1 per ticket</p>
              <p className="vexa-text-muted mt-0.5">
                Sandbox preview only — real payment provider credentials are required for live checkout.
              </p>
            </div>
            <button
              type="button"
              onClick={() => purchaseSandboxTickets(3)}
              className="h-9 rounded-lg border border-[#B98AE8]/50 px-3.5 text-xs font-semibold text-[#B98AE8] hover:bg-[#B98AE8] hover:text-[#17121F] cursor-pointer whitespace-nowrap shrink-0"
            >
              +3 Sandbox Tickets
            </button>
          </div>

          <p className="flex items-start gap-2 text-xs vexa-text-muted">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#D9B978] mt-0.5" aria-hidden="true" />
            <span>
              Transparency notice: In production, all paid and free vote transactions are validated atomically server-side. Paid tickets count toward official totals in a separately audited column.
            </span>
          </p>
        </div>

        {/* Side Leaderboard / Vote History */}
        <div className="lg:col-span-5 space-y-6">
          {mode === 'special' && (
            <div className="vexa-panel rounded-2xl p-6">
              <h3 className="font-display text-2xl font-semibold mb-4">
                Special Event Standings
              </h3>
              <div className="divide-y divide-[var(--vexa-border)]">
                {specialLeaders.map((row, idx) => (
                  <div key={row.artist!.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-xs text-[#D9B978] w-5 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="text-sm font-medium truncate">{row.artist!.name}</span>
                    </div>
                    <span className="font-mono text-xs font-semibold tabular-nums">
                      {row.votes.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="vexa-panel rounded-2xl p-6">
            <h3 className="font-display text-2xl font-semibold mb-4">Your Vote History</h3>
            {voteHistory.length === 0 ? (
              <p className="text-xs vexa-text-muted">
                No votes cast yet this session. Your recorded ballots will appear here.
              </p>
            ) : (
              <div className="divide-y divide-[var(--vexa-border)] max-h-[340px] overflow-y-auto pr-1">
                {voteHistory.map((v) => (
                  <div key={v.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{v.artistName}</p>
                      <p className="text-[11px] vexa-text-muted truncate">
                        {v.categoryName} · {v.ticketType} · {v.createdAt}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#D9B978] tabular-nums shrink-0">
                      +{v.votes}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {confirmOpen && selectedArtist && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0D0914]/82 backdrop-blur-md"
          onClick={() => setConfirmOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl vexa-panel-gold p-7 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 text-[#D9B978]">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              <h2 className="font-display text-3xl font-semibold">Confirm Vote</h2>
            </div>
            <div className="rounded-xl bg-[var(--vexa-surface)] p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="vexa-text-muted">Nominee</span>
                <span className="font-semibold">{selectedArtist.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="vexa-text-muted">Campaign</span>
                <span className="font-semibold">
                  {mode === 'special' ? SPECIAL_EVENT.title : currentCat.title}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="vexa-text-muted">Ticket type</span>
                <span className="font-semibold capitalize">{ticketType}</span>
              </div>
              <div className="flex justify-between border-t border-[var(--vexa-border)] pt-2">
                <span className="vexa-text-muted">Tickets used</span>
                <span className="font-mono font-semibold text-[#D9B978] tabular-nums">
                  {qty}
                </span>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="flex-1 h-10 rounded-lg border border-[var(--vexa-border)] text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmVote}
                className="flex-1 h-10 rounded-lg bg-[#D9B978] text-[#17121F] text-xs font-semibold hover:bg-[#EFD69F] cursor-pointer"
              >
                Confirm Vote
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
