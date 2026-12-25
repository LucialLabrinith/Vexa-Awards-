import React, { useMemo, useState } from 'react';
import { Trophy } from 'lucide-react';
import { useVexa } from '../context/VexaContext';
import { COUNTRY_FLAGS } from '../types/vexa';
import { getInitials } from './HoloCrest';

type LbTab = 'all' | 'solo' | 'groups' | 'couples' | 'communities' | 'special';

export const LeaderboardsPage: React.FC = () => {
  const { artists, communities, specialEventVotes, setSelectedArtistId, openTreeForArtist } = useVexa();
  const [tab, setTab] = useState<LbTab>('couples');

  const rankedArtists = useMemo(() => {
    const base = artists.filter((a) => {
      if (tab === 'solo') return !a.is_couple && !a.is_group;
      if (tab === 'groups') return a.is_group;
      if (tab === 'couples') return a.is_couple;
      return true;
    });
    return [...base].sort((a, b) => {
      const diff =
        b.free_votes + b.paid_votes + (b.subscriber_votes ?? 0) -
        (a.free_votes + a.paid_votes + (a.subscriber_votes ?? 0));
      return diff !== 0 ? diff : a.name.localeCompare(b.name);
    });
  }, [artists, tab]);

  const rankedCommunities = useMemo(
    () => [...communities].sort((a, b) => b.activityPoints - a.activityPoints),
    [communities]
  );

  const rankedSpecial = useMemo(() => {
    return Object.entries(specialEventVotes)
      .map(([id, votes]) => ({ artist: artists.find((a) => a.id === id), votes }))
      .filter((x) => x.artist)
      .sort((a, b) => b.votes - a.votes);
  }, [artists, specialEventVotes]);

  return (
    <div className="space-y-6 vexa-page-enter">
      <header>
        <p className="text-xs font-medium text-[#D9B978] inline-flex items-center gap-1.5">
          <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Season 2026 Standings</span>
        </p>
        <h1 className="mt-1 font-display text-4xl font-semibold">Leaderboards</h1>
        <p className="mt-1 text-xs vexa-text-muted">
          Verified aggregate totals only — private voter identities are never exposed.
        </p>
      </header>

      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'all', label: 'All Nominees' },
            { id: 'solo', label: 'Solo Artists' },
            { id: 'groups', label: 'Music Groups' },
            { id: 'couples', label: 'On-Screen Couples' },
            { id: 'communities', label: 'Community Activity' },
            { id: 'special', label: 'Special Events' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`h-9 rounded-lg px-3.5 text-xs font-semibold cursor-pointer ${
              tab === t.id ? 'bg-[#D9B978] text-[#17121F]' : 'vexa-panel hover:border-[#D9B978]/50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'communities' ? (
        <div className="vexa-panel rounded-2xl divide-y divide-[var(--vexa-border)]">
          {rankedCommunities.map((c, idx) => (
            <div key={c.id} className="p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <span className="font-mono text-sm text-[#D9B978] w-6 tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{c.name}</p>
                  <p className="text-xs vexa-text-muted">
                    {COUNTRY_FLAGS[c.country]} {c.artistName} · {c.memberCount.toLocaleString()} members
                  </p>
                </div>
              </div>
              <span className="font-mono text-sm font-semibold text-[#E88DAF] tabular-nums">
                {c.activityPoints.toLocaleString()} pts
              </span>
            </div>
          ))}
        </div>
      ) : tab === 'special' ? (
        <div className="vexa-panel rounded-2xl divide-y divide-[var(--vexa-border)]">
          {rankedSpecial.length === 0 ? (
            <div className="p-8 text-center text-xs vexa-text-muted">
              All nominees start at 0 special-event votes. Cast a ballot in The Million Vote Moment to see standings assemble live.
            </div>
          ) : (
            rankedSpecial.map((row, idx) => (
              <div key={row.artist!.id} className="p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <span className="font-mono text-sm text-[#B98AE8] w-6 tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{row.artist!.name}</p>
                    <p className="text-xs vexa-text-muted">The Million Vote Moment</p>
                  </div>
                </div>
                <span className="font-mono text-sm font-semibold text-[#D9B978] tabular-nums">
                  {row.votes.toLocaleString()}
                </span>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="vexa-panel rounded-2xl divide-y divide-[var(--vexa-border)]">
          {rankedArtists.slice(0, 35).map((a, idx) => {
            const total = a.free_votes + a.paid_votes + (a.subscriber_votes ?? 0);
            return (
              <div
                key={a.id}
                className="w-full p-3.5 flex items-center justify-between gap-3 hover:bg-[var(--vexa-surface)] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setSelectedArtistId(a.id)}
                  className="flex flex-1 items-center gap-3.5 min-w-0 text-left cursor-pointer"
                >
                  <span
                    className={`font-mono text-sm font-semibold w-6 tabular-nums ${
                      idx === 0 ? 'text-[#EFD69F]' : idx < 3 ? 'text-[#E88DAF]' : 'vexa-text-muted'
                    }`}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="h-11 w-10 rounded-t-full rounded-b-md overflow-hidden border border-[#D9B978]/45 bg-[#1C1426] shrink-0 relative">
                    {a.image_url ? (
                      <img src={a.image_url} alt={a.name} referrerPolicy="no-referrer" className="h-full w-full object-cover object-top" />
                    ) : a.is_couple && a.partner_images?.[0] ? (
                      <img src={a.partner_images[0]} alt={a.name} referrerPolicy="no-referrer" className="h-full w-full object-cover object-top" />
                    ) : (
                      <div className="h-full w-full vexa-holo-crest flex items-center justify-center text-[10px] font-semibold text-[#EFD69F]">
                        {getInitials(a.name)}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{a.name}</p>
                    <p className="text-xs vexa-text-muted truncate">
                      {COUNTRY_FLAGS[a.country]} {a.country} · {a.category}
                    </p>
                  </div>
                </button>
                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => openTreeForArtist(a.id)}
                    className="hidden sm:inline-flex h-8 items-center gap-1 rounded-lg border border-[#16A34A]/65 bg-[#174C3A]/85 px-2.5 text-[11px] font-semibold text-[#EFD69F] hover:bg-[#1D5E46] hover:border-[#4ADE80] cursor-pointer whitespace-nowrap"
                  >
                    <span aria-hidden="true">🎄</span>
                    <span>Decorate 3D Tree</span>
                  </button>
                  <span className="font-mono text-sm font-semibold tabular-nums min-w-[2.5rem] text-right">
                    {total.toLocaleString()}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
