import React, { useMemo, useRef, useState } from 'react';
import { ShieldCheck, Zap, Clock, CheckCircle2, Share2, Plus, Search } from 'lucide-react';
import { useVexa } from '../context/VexaContext';
import { SPECIAL_EVENT } from '../catalog/platformData';
import { COUNTRY_FLAGS, type VexaCountry } from '../types/vexa';
import { NomineeCard } from './NomineeCard';
import { FramedVoteButton } from './FramedVoteButton';
import { VoteBurstOverlay } from './VexaMascots';
import { NomineeSharePosterModal } from './NomineeSharePoster';
import { AddArtistModal } from './AddArtistModal';

export const VotingPage: React.FC = () => {
  const {
    artists,
    categories,
    activeCategoryFilter,
    wallet,
    castVote,
    voteHistory,
    specialEventVotes,
    openCheckout,
    user,
    isSuperAdmin,
    seasonConfig,
    grantPromoVotesToSpecialWinner,
    setRoute,
    setSelectedArtistId,
    hydrateArtist,
    handleImageError,
    requestPhotoUpload,
  } = useVexa();
  const boothRef = useRef<HTMLDivElement>(null);

  const [mode, setMode] = useState<'standard' | 'special'>('standard');
  const activeCategories = categories.filter((c) => c.campaignStatus === 'Active');
  const [catId, setCatId] = useState<string>(
    activeCategoryFilter && activeCategories.some((c) => c.id === activeCategoryFilter)
      ? activeCategoryFilter
      : ''
  );
  const [artistId, setArtistId] = useState<string>('');
  const [ticketType, setTicketType] = useState<'hearts' | 'free' | 'purchased' | 'subscriber' | 'promo'>('hearts');
  const [qty, setQty] = useState<number>(1);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [burst, setBurst] = useState<{ artistName: string; amount: number; updatedTotal: number } | null>(null);
  const [sharePosterArtistId, setSharePosterArtistId] = useState<string | null>(null);
  const [showAddArtist, setShowAddArtist] = useState(false);
  const [gallerySearch, setGallerySearch] = useState('');
  const [galleryType, setGalleryType] = useState<'all' | 'solo' | 'groups' | 'couples'>('all');
  const [galleryCountry, setGalleryCountry] = useState<'All' | VexaCountry>('All');
  const galleryGridRef = useRef<HTMLDivElement>(null);

  const currentCat = categories.find((c) => c.id === catId) || null;

  const eligibleNominees = useMemo(() => {
    if (mode === 'special' || !currentCat) return artists;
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

  const groupedAllNominees = useMemo(() => {
    const couples = artists.filter((a) => a.is_couple).sort((a, b) => a.name.localeCompare(b.name));
    const groups = artists.filter((a) => a.is_group).sort((a, b) => a.name.localeCompare(b.name));
    const solo = artists
      .filter((a) => !a.is_couple && !a.is_group)
      .sort((a, b) => a.name.localeCompare(b.name));
    return { couples, groups, solo };
  }, [artists]);

  const selectedArtist = artistId ? artists.find((a) => a.id === artistId) || null : null;

  const balanceFor = (t: typeof ticketType) => {
    if (t === 'hearts') return wallet.hearts;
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

  // Track most recently voted artist order so recently voted artists rise to the very top
  const recentVoteOrder = useMemo(() => {
    const map = new Map<string, number>();
    voteHistory.forEach((v, idx) => {
      if (!map.has(v.artistId)) {
        map.set(v.artistId, idx);
      }
    });
    return map;
  }, [voteHistory]);

  const filteredAllNominees = useMemo(() => {
    const q = gallerySearch.trim().toLowerCase();
    const list = artists.filter((a) => {
      if (galleryType === 'couples' && !a.is_couple) return false;
      if (galleryType === 'groups' && !a.is_group) return false;
      if (galleryType === 'solo' && (a.is_couple || a.is_group)) return false;
      if (galleryCountry !== 'All' && a.country !== galleryCountry) return false;
      if (q) {
        const matchName = a.name.toLowerCase().includes(q);
        const matchCountry = a.country.toLowerCase().includes(q);
        const matchCat = a.category.toLowerCase().includes(q);
        const matchPartner = a.partners?.some((p) => p.toLowerCase().includes(q));
        if (!matchName && !matchCountry && !matchCat && !matchPartner) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const aRecent = recentVoteOrder.has(a.id) ? recentVoteOrder.get(a.id)! : Infinity;
      const bRecent = recentVoteOrder.has(b.id) ? recentVoteOrder.get(b.id)! : Infinity;
      if (aRecent !== bRecent) return aRecent - bRecent;
      const aVotes = a.free_votes + a.paid_votes + (a.subscriber_votes ?? 0);
      const bVotes = b.free_votes + b.paid_votes + (b.subscriber_votes ?? 0);
      if (bVotes !== aVotes) return bVotes - aVotes;
      return a.name.localeCompare(b.name);
    });
  }, [artists, galleryCountry, gallerySearch, galleryType, recentVoteOrder]);

  const handleQuickVoteNominee = (nomineeId: string) => {
    const target = artists.find((a) => a.id === nomineeId);
    if (!target) return;
    setMode('standard');
    const matchCat =
      (target.is_couple && activeCategories.find((c) => c.filter === 'couple')) ||
      (target.is_group && activeCategories.find((c) => c.filter === 'group')) ||
      (/actress/i.test(target.category) && activeCategories.find((c) => c.filter === 'actress')) ||
      (/actor/i.test(target.category) && activeCategories.find((c) => c.filter === 'actor')) ||
      activeCategories.find((c) => c.filter === 'solo') ||
      activeCategories.find((c) => c.filter === 'all') ||
      activeCategories[0];
    if (matchCat) {
      setCatId(matchCat.id);
    }
    setArtistId(target.id);
    setConfirmOpen(true);
  };

  const canCast =
    Boolean(selectedArtist) &&
    (mode === 'special' || Boolean(currentCat)) &&
    balanceFor(ticketType) >= qty;

  const handleConfirmVote = () => {
    if (!selectedArtist) return;
    if (mode === 'standard' && !currentCat) return;
    const ok = castVote({
      artistId: selectedArtist.id,
      categoryId: mode === 'special' ? SPECIAL_EVENT.id : currentCat!.id,
      categoryName: mode === 'special' ? SPECIAL_EVENT.title : currentCat!.title,
      ticketType,
      amount: qty,
      isSpecialEvent: mode === 'special',
    });
    if (ok) {
      const updatedTotal =
        (selectedArtist.free_votes || 0) +
        (selectedArtist.paid_votes || 0) +
        (selectedArtist.subscriber_votes || 0) +
        (selectedArtist.promo_votes || 0) +
        qty;
      setConfirmOpen(false);
      setBurst({ artistName: selectedArtist.name, amount: qty, updatedTotal });
      window.setTimeout(() => setBurst(null), 2600);
    }
  };

  return (
    <div className="space-y-8 vexa-page-enter">
      <VoteBurstOverlay
        visible={Boolean(burst)}
        artistName={burst?.artistName || ''}
        amount={burst?.amount || 0}
        updatedTotal={burst?.updatedTotal || 0}
      />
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

      {/* Live 1v1 Fandom Clash Banner (configured in Super-Admin Command Center) */}
      {(() => {
        const clashA = seasonConfig.clashArtistAId
          ? artists.find((a) => a.id === seasonConfig.clashArtistAId)
          : null;
        const clashB = seasonConfig.clashArtistBId
          ? artists.find((a) => a.id === seasonConfig.clashArtistBId)
          : null;
        if (!clashA || !clashB || clashA.id === clashB.id) return null;
        const totalA =
          clashA.free_votes + clashA.paid_votes + (clashA.subscriber_votes ?? 0) + (clashA.promo_votes ?? 0);
        const totalB =
          clashB.free_votes + clashB.paid_votes + (clashB.subscriber_votes ?? 0) + (clashB.promo_votes ?? 0);
        const sum = Math.max(1, totalA + totalB);
        const pctA = Math.round((totalA / sum) * 100);
        return (
          <section className="rounded-2xl border border-[#D9B978]/45 bg-[#20162D]/95 p-5 sm:p-6 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D9B978]">
                <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Featured 1v1 Fandom Clash</span>
              </p>
              <span className="text-[11px] vexa-text-muted">Live combined ledger totals</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-center">
              <button
                type="button"
                onClick={() => handleQuickVoteNominee(clashA.id)}
                className="md:col-span-5 flex items-center justify-between gap-3 rounded-xl border border-[#B98AE8]/40 bg-[#17121F] px-4 py-3 text-left hover:border-[#D9B978] cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="font-display text-lg font-semibold truncate text-white">{clashA.name}</p>
                  <p className="text-[11px] font-mono text-[#D9B978] tabular-nums">
                    {totalA.toLocaleString()} votes ({pctA}%)
                  </p>
                </div>
                <span className="shrink-0 rounded-lg bg-[#8FD8FF] px-3 py-1.5 text-xs font-bold text-[#17121F]">
                  👑 Vote
                </span>
              </button>
              <div className="md:col-span-1 text-center font-display text-sm font-bold text-[#E88DAF]">
                VS
              </div>
              <button
                type="button"
                onClick={() => handleQuickVoteNominee(clashB.id)}
                className="md:col-span-5 flex items-center justify-between gap-3 rounded-xl border border-[#E88DAF]/40 bg-[#17121F] px-4 py-3 text-left hover:border-[#D9B978] cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="font-display text-lg font-semibold truncate text-white">{clashB.name}</p>
                  <p className="text-[11px] font-mono text-[#E88DAF] tabular-nums">
                    {totalB.toLocaleString()} votes ({100 - pctA}%)
                  </p>
                </div>
                <span className="shrink-0 rounded-lg bg-[#8FD8FF] px-3 py-1.5 text-xs font-bold text-[#17121F]">
                  👑 Vote
                </span>
              </button>
            </div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#17121F] flex">
              <div className="h-full bg-[#B98AE8] transition-all duration-500" style={{ width: `${pctA}%` }} />
              <div className="h-full bg-[#E88DAF] transition-all duration-500" style={{ width: `${100 - pctA}%` }} />
            </div>
          </section>
        );
      })()}

      {/* Special Event Banner */}
      {mode === 'special' && (
        <section className="vexa-panel-gold rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B98AE8]">
              <Zap className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                Special Voting Event · {seasonConfig.millionVoteEnabled ? 'Live Separate Ledger' : 'Paused by Admin'}
              </span>
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold">
              {SPECIAL_EVENT.title}
            </h2>
            <p className="mt-1.5 text-sm text-[#D9B978]">{SPECIAL_EVENT.subtitle}</p>
            <p className="mt-2 max-w-[64ch] text-xs vexa-text-muted">{SPECIAL_EVENT.rules}</p>
            {!seasonConfig.millionVoteEnabled && (
              <p className="mt-3 inline-block rounded-lg border border-[#E88DAF]/45 bg-[#E88DAF]/12 px-3 py-1.5 text-xs text-[#FBD3E2]">
                This Million Vote round is currently paused by the VEXA 100 event team. Standard voting remains open.
              </p>
            )}
          </div>
          <div className="shrink-0 space-y-2 text-left lg:text-right">
            <p className="inline-flex items-center gap-1.5 text-xs vexa-text-muted">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Event Day Window</span>
            </p>
            <p className="font-mono text-xl font-semibold text-[#D9B978] tabular-nums">
              1,000,000 Promo Votes
            </p>
            {isSuperAdmin && (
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

      {/* Voting Form + Balances */}
      <div ref={boothRef} className="grid grid-cols-1 lg:grid-cols-12 gap-6 scroll-mt-24">
        <div className="lg:col-span-7 vexa-panel rounded-2xl p-6 space-y-5">
          {mode === 'standard' && (
            <div>
              <label className="block text-xs font-medium vexa-text-muted mb-1.5">
                Award category (31-day active campaign)
              </label>
              <select
                value={catId}
                onChange={(e) => {
                  const next = e.target.value;
                  setCatId(next);
                  setArtistId('');
                }}
                className="h-11 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-sm focus:border-[#D9B978] focus:outline-none"
              >
                <option value="">Select a category…</option>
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
              Select nominee ({eligibleNominees.length} available)
            </label>
            <select
              value={artistId}
              onChange={(e) => setArtistId(e.target.value)}
              className="h-11 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-sm focus:border-[#D9B978] focus:outline-none"
            >
              <option value="">Select a nominee from all {artists.length}…</option>
              {mode === 'special' || !currentCat ? (
                <>
                  <optgroup label={`Solo Artists (${groupedAllNominees.solo.length})`}>
                    {groupedAllNominees.solo.map((a) => (
                      <option key={a.id} value={a.id}>
                        {COUNTRY_FLAGS[a.country]} {a.name} — {a.country} ({a.category})
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label={`Music Groups (${groupedAllNominees.groups.length})`}>
                    {groupedAllNominees.groups.map((a) => (
                      <option key={a.id} value={a.id}>
                        {COUNTRY_FLAGS[a.country]} {a.name} — {a.country} ({a.category})
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label={`On-Screen Couples (${groupedAllNominees.couples.length})`}>
                    {groupedAllNominees.couples.map((a) => (
                      <option key={a.id} value={a.id}>
                        {COUNTRY_FLAGS[a.country]} {a.name} — {a.country} ({a.category})
                      </option>
                    ))}
                  </optgroup>
                </>
              ) : (
                [...eligibleNominees]
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {COUNTRY_FLAGS[a.country]} {a.name} — {a.country} ({a.category})
                    </option>
                  ))
              )}
            </select>
          </div>

          <div>
            <p className="text-xs font-medium vexa-text-muted mb-2">
              Vote source · Hearts ARE votes (1 ❤️ = 1 Vote)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {(
                [
                  { id: 'hearts', label: 'Hearts ❤️', bal: wallet.hearts, color: 'text-[#E88DAF]' },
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

            <FramedVoteButton
              variant="compact"
              label="Vote"
              subtitle={
                selectedArtist
                  ? `${qty} ${ticketType === 'hearts' ? '❤️' : 'ballot'}${qty > 1 ? 's' : ''} · ${selectedArtist.name}`
                  : 'Select category & nominee'
              }
              onClick={() => setConfirmOpen(true)}
              disabled={!canCast}
              className="sm:w-[260px]"
            />
          </div>

          {selectedArtist && (
            <button
              type="button"
              onClick={() => setSharePosterArtistId(selectedArtist.id)}
              className="inline-flex h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-[#E88DAF]/55 bg-[#E88DAF]/12 px-4 text-xs font-semibold text-[#FBD3E2] hover:bg-[#E88DAF] hover:text-[#17121F] cursor-pointer"
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Share {selectedArtist.name} Voting Poster on X (+Streak)</span>
            </button>
          )}

          <div className="rounded-xl bg-[var(--vexa-surface)] p-4 border border-[var(--vexa-border)] space-y-3">
            <div className="text-xs">
              <p className="font-semibold">Get Power Tickets via Razorpay</p>
              <p className="vexa-text-muted mt-0.5">
                Tickets credit straight to your VEXA wallet once our verified Razorpay webhook confirms payment.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => openCheckout('1_ticket')}
                className="h-9 rounded-lg border border-[#B98AE8]/50 px-3.5 text-xs font-semibold text-[#B98AE8] hover:bg-[#B98AE8] hover:text-[#17121F] cursor-pointer whitespace-nowrap"
              >
                1 Ticket ($1 / ₹85)
              </button>
              <button
                type="button"
                onClick={() => openCheckout('6_tickets')}
                className="h-9 rounded-lg bg-[#D9B978] px-3.5 text-xs font-semibold text-[#17121F] hover:bg-[#EFD69F] cursor-pointer whitespace-nowrap"
              >
                6 Tickets ($5 / ₹425)
              </button>
              <button
                type="button"
                onClick={() => openCheckout('35_tickets')}
                className="h-9 rounded-lg border border-[#D9B978]/60 px-3.5 text-xs font-semibold text-[#D9B978] hover:bg-[#D9B978] hover:text-[#17121F] cursor-pointer whitespace-nowrap"
              >
                35 Tickets ($25 / ₹2,100)
              </button>
            </div>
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

      {/* ALL 202+ Nominees Visual Voting Grid — Image + Bold VOTE button directly below every artist */}
      <section className="pt-4 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-semibold">
              All {artists.length} Nominees — Tap <span className="text-[#D9B978]">VOTE</span> Below Any Portrait
            </h2>
            <p className="text-xs vexa-text-muted mt-1">
              Most recently voted nominees appear at the top. Search or tap <strong className="text-[#D9B978]">VOTE</strong> directly below any portrait!
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddArtist(true)}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#B98AE8] px-4 text-xs font-semibold text-[#17121F] hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0 shadow-lg"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Asian Artist (Not Listed)</span>
          </button>
        </div>

        {/* Search & Filters */}
        <div className="vexa-panel rounded-2xl p-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                galleryGridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="flex flex-1 gap-2"
            >
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 vexa-text-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={gallerySearch}
                  onChange={(e) => setGallerySearch(e.target.value)}
                  placeholder={`Search all ${artists.length} nominees by name, group, couple, or country…`}
                  className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] pl-9 pr-3 text-xs focus:border-[#D9B978] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#D9B978] px-4 text-xs font-bold text-[#17121F] hover:bg-[#EFD69F] cursor-pointer whitespace-nowrap shrink-0"
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Search</span>
              </button>
              {gallerySearch && (
                <button
                  type="button"
                  onClick={() => setGallerySearch('')}
                  className="h-10 rounded-lg border border-[var(--vexa-border)] px-3 text-xs font-medium vexa-text-muted hover:text-[var(--vexa-text)] cursor-pointer shrink-0"
                >
                  Clear
                </button>
              )}
            </form>

            <div className="inline-flex flex-wrap gap-1 rounded-lg bg-[var(--vexa-surface)] border border-[var(--vexa-border)] p-1">
              {(
                [
                  { id: 'all', label: `All (${artists.length})` },
                  { id: 'solo', label: 'Solo' },
                  { id: 'groups', label: 'Groups' },
                  { id: 'couples', label: 'Couples' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setGalleryType(t.id)}
                  className={`h-8 rounded-md px-3 text-xs font-semibold cursor-pointer ${
                    galleryType === t.id
                      ? 'bg-[#D9B978] text-[#17121F]'
                      : 'vexa-text-muted hover:text-[var(--vexa-text)]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                'All',
                'Thailand',
                'South Korea',
                'China',
                'Taiwan',
                'Japan',
                'Philippines',
                'Indonesia',
              ] as const
            ).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setGalleryCountry(c)}
                className={`h-7 rounded-lg px-2.5 text-[11px] font-medium border cursor-pointer ${
                  galleryCountry === c
                    ? 'border-[#D9B978] bg-[#D9B978]/18 text-[#EFD69F]'
                    : 'border-[var(--vexa-border)] vexa-text-muted hover:text-[var(--vexa-text)]'
                }`}
              >
                {c === 'All' ? 'All Regions' : `${COUNTRY_FLAGS[c]} ${c}`}
              </button>
            ))}
          </div>
        </div>

        {filteredAllNominees.length === 0 ? (
          <div className="vexa-panel rounded-2xl p-8 text-center space-y-3">
            <p className="text-sm vexa-text-muted">
              No nominee matches &ldquo;{gallerySearch}&rdquo;. Is your artist Asian? Add them below and vote right away!
            </p>
            <button
              type="button"
              onClick={() => setShowAddArtist(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#D9B978] px-5 text-xs font-semibold text-[#17121F] hover:bg-[#EFD69F] cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Asian Artist &amp; Vote</span>
            </button>
          </div>
        ) : (
          <div ref={galleryGridRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 scroll-mt-24">
            {filteredAllNominees.map((artist, idx) => (
              <div key={artist.id} className="relative">
                {recentVoteOrder.has(artist.id) && (
                  <span className="pointer-events-none absolute top-2 left-2 z-20 rounded-md border border-[#D9B978]/75 bg-[#120C1A]/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#EFD69F] shadow">
                    Recently Voted
                  </span>
                )}
                <NomineeCard
                  artist={artist}
                  displayRank={idx + 1}
                  onVisible={(id) => void hydrateArtist(id)}
                  onQuickVote={() => handleQuickVoteNominee(artist.id)}
                  onOpenDetail={(a) => setSelectedArtistId(a.id)}
                  onRequestUpload={requestPhotoUpload}
                  onImageError={handleImageError}
                />
              </div>
            ))}
          </div>
        )}
      </section>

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
                  {mode === 'special' ? SPECIAL_EVENT.title : currentCat?.title || 'Standard Campaign'}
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
      <NomineeSharePosterModal
        artist={sharePosterArtistId ? artists.find((a) => a.id === sharePosterArtistId) || null : null}
        onClose={() => setSharePosterArtistId(null)}
      />
      <AddArtistModal
        open={showAddArtist}
        onClose={() => setShowAddArtist(false)}
        onAdded={(created) => {
          handleQuickVoteNominee(created.id);
        }}
      />
    </div>
  );
};
