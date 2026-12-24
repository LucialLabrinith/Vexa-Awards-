import React, { useEffect, useState } from 'react';
import { Swords, Ticket } from 'lucide-react';
import { useVexa } from '../context/VexaContext';
import { COUNTRY_FLAGS, type Artist } from '../types/vexa';
import { HoloCrest } from './HoloCrest';

const CoupleThumb: React.FC<{
  artist: Artist;
  onImageError: (id: string, target: 'primary' | 'partner0' | 'partner1') => void;
}> = ({ artist, onImageError }) => {
  const p0 = artist.partner_images?.[0] || '';
  const p1 = artist.partner_images?.[1] || '';

  if (artist.image_url) {
    return (
      <img
        src={artist.image_url}
        alt={artist.name}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => onImageError(artist.id, 'primary')}
        className="h-44 w-full object-cover object-top"
      />
    );
  }

  if (artist.is_couple) {
    return (
      <div className="grid grid-cols-2 h-44 w-full gap-px bg-[#D9B978]/35">
        <div className="relative h-full w-full overflow-hidden bg-[#1D1528]">
          {p0 ? (
            <img
              src={p0}
              alt={artist.partners?.[0] || artist.name}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => onImageError(artist.id, 'partner0')}
              className="h-full w-full object-cover object-top"
            />
          ) : (
            <HoloCrest
              name={artist.partners?.[0] || artist.name}
              country={artist.country}
              variant="primary"
              align="left"
            />
          )}
        </div>
        <div className="relative h-full w-full overflow-hidden bg-[#1D1528]">
          {p1 ? (
            <img
              src={p1}
              alt={artist.partners?.[1] || artist.name}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => onImageError(artist.id, 'partner1')}
              className="h-full w-full object-cover object-top"
            />
          ) : (
            <HoloCrest
              name={artist.partners?.[1] || artist.name}
              country={artist.country}
              variant="alt"
              align="right"
            />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="h-44 w-full overflow-hidden">
      <HoloCrest name={artist.name} country={artist.country} variant="primary" />
    </div>
  );
};

export const FandomClashCard: React.FC = () => {
  const { artists, castVote, hydrateArtist, handleImageError, wallet, setSelectedArtistId } =
    useVexa();

  // Default 1v1 Fandom Clash: JoongDunk vs. PondPhuwin
  const defaultLeft = artists.find((a) => a.name === 'JoongDunk')?.id || 'couple-3';
  const defaultRight = artists.find((a) => a.name === 'PondPhuwin')?.id || 'couple-1';

  const [leftId, setLeftId] = useState(defaultLeft);
  const [rightId, setRightId] = useState(defaultRight);

  const left = artists.find((a) => a.id === leftId) || artists[0];
  const right = artists.find((a) => a.id === rightId) || artists[1];

  useEffect(() => {
    if (left) void hydrateArtist(left.id);
    if (right) void hydrateArtist(right.id);
  }, [left?.id, right?.id, hydrateArtist]);

  if (!left || !right) return null;

  const leftVotes = left.free_votes + left.paid_votes + (left.subscriber_votes ?? 0);
  const rightVotes = right.free_votes + right.paid_votes + (right.subscriber_votes ?? 0);
  const combined = Math.max(1, leftVotes + rightVotes);
  const leftPct = Math.round((leftVotes / combined) * 100);
  const rightPct = 100 - leftPct;

  const voteQuick = (target: Artist) => {
    const ticketType = wallet.freeTickets > 0 ? 'free' : wallet.purchasedTickets > 0 ? 'purchased' : 'free';
    castVote({
      artistId: target.id,
      categoryId: 'fandom-clash',
      categoryName: '1v1 Fandom Clash',
      ticketType,
      amount: 1,
    });
  };

  return (
    <section className="vexa-panel-gold rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D9B978]">
            <Swords className="h-3.5 w-3.5" aria-hidden="true" />
            <span>1v1 Fandom Clash · Live Head-to-Head</span>
          </p>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold">
            {left.name} vs. {right.name}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            aria-label="Choose first clash nominee"
            value={leftId}
            onChange={(e) => setLeftId(e.target.value)}
            className="h-9 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-2.5 text-xs focus:border-[#D9B978] focus:outline-none"
          >
            {artists.filter((a) => a.is_couple).map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          <span className="vexa-text-muted font-semibold">VS</span>
          <select
            aria-label="Choose second clash nominee"
            value={rightId}
            onChange={(e) => setRightId(e.target.value)}
            className="h-9 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-2.5 text-xs focus:border-[#D9B978] focus:outline-none"
          >
            {artists.filter((a) => a.is_couple).map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          { item: left, votes: leftVotes, pct: leftPct, accent: 'bg-[#D9B978] text-[#17121F] hover:bg-[#EFD69F]' },
          { item: right, votes: rightVotes, pct: rightPct, accent: 'bg-[#B98AE8] text-[#17121F] hover:bg-[#D2B0F2]' },
        ].map(({ item, votes, pct, accent }) => (
          <div
            key={item.id}
            className="rounded-xl overflow-hidden border border-[var(--vexa-border)] bg-[var(--vexa-surface)] flex flex-col"
          >
            <button
              type="button"
              onClick={() => setSelectedArtistId(item.id)}
              className="relative block w-full text-left cursor-pointer"
            >
              <CoupleThumb artist={item} onImageError={handleImageError} />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#120D19] via-[#120D19]/70 to-transparent"
              />
              <div className="absolute inset-x-3 bottom-2.5 flex items-end justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-display text-2xl font-semibold text-[#F1EAF3] leading-none truncate">
                    {item.name}
                  </p>
                  <p className="mt-1 text-[11px] text-[#F1EAF3]/80 truncate">
                    {COUNTRY_FLAGS[item.country]} {item.country}
                    {item.work_note ? ` · ${item.work_note}` : ''}
                  </p>
                </div>
                <span className="font-mono text-sm font-semibold text-[#EFD69F] tabular-nums shrink-0">
                  {pct}%
                </span>
              </div>
            </button>
            <div className="p-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-mono text-sm font-semibold tabular-nums">
                  {votes.toLocaleString()}
                </p>
                <p className="text-[11px] vexa-text-muted">total votes</p>
              </div>
              <button
                type="button"
                onClick={() => voteQuick(item)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${accent}`}
              >
                <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Vote {item.name}</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Head-to-head progress bar */}
      <div className="space-y-1.5">
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--vexa-surface)] border border-[var(--vexa-border)] flex">
          <div
            className="h-full bg-gradient-to-r from-[#D9B978] to-[#EFD69F] transition-all duration-300"
            style={{ width: `${leftPct}%` }}
          />
          <div
            className="h-full bg-gradient-to-r from-[#B98AE8] to-[#E88DAF] transition-all duration-300"
            style={{ width: `${rightPct}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] vexa-text-muted tabular-nums">
          <span>
            {left.name}: {leftPct}% ({leftVotes.toLocaleString()})
          </span>
          <span>
            {right.name}: {rightPct}% ({rightVotes.toLocaleString()})
          </span>
        </div>
      </div>
    </section>
  );
};
