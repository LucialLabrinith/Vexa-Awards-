import React, { useMemo, useState } from 'react';
import { Crown, Trophy, Users, Sparkles } from 'lucide-react';
import { useVexa } from '../context/VexaContext';
import {
  COUNTRY_FLAGS,
  getArtistEntryType,
  type Artist,
  type CountryFilter,
} from '../types/vexa';
import { getInitials } from './HoloCrest';

type ArenaTab = 'solo' | 'group' | 'couple';
type ExtraTab = 'communities' | 'special' | null;

const REGION_FILTERS: Array<{ id: CountryFilter; label: string }> = [
  { id: 'All', label: 'All Asia' },
  { id: 'South Korea', label: '🇰🇷 South Korea' },
  { id: 'Thailand', label: '🇹🇭 Thailand' },
  { id: 'Philippines', label: '🇵🇭 Philippines' },
  { id: 'Japan', label: '🇯🇵 Japan' },
  { id: 'China & Taiwan', label: '🇨🇳 China/Taiwan' },
  { id: 'Indonesia', label: '🇮🇩 Indonesia' },
];

function totalVotesFor(a: Artist): number {
  return (a.free_votes || 0) + (a.paid_votes || 0) + (a.subscriber_votes ?? 0) + (a.promo_votes ?? 0);
}

const PodiumCard: React.FC<{
  artist: Artist;
  rank: 1 | 2 | 3;
  onSelect: (id: string) => void;
  onDecorate: (id: string) => void;
}> = ({ artist, rank, onSelect, onDecorate }) => {
  const votes = totalVotesFor(artist);
  const styles =
    rank === 1
      ? 'border-[#D9B978]/85 shadow-[0_0_40px_rgba(217,185,120,0.28)] md:-translate-y-4 bg-gradient-to-b from-[#30203C]/95 via-[#22172E]/95 to-[#17121F]'
      : rank === 2
        ? 'border-[#B98AE8]/60 shadow-[0_0_28px_rgba(185,138,232,0.18)] bg-gradient-to-b from-[#2A1D38]/92 to-[#17121F]'
        : 'border-[#E88DAF]/60 shadow-[0_0_28px_rgba(232,141,175,0.18)] bg-gradient-to-b from-[#2C192A]/92 to-[#17121F]';

  const badgeTone =
    rank === 1
      ? 'bg-[#D9B978] text-[#17121F]'
      : rank === 2
        ? 'bg-[#B98AE8] text-[#17121F]'
        : 'bg-[#E88DAF] text-[#17121F]';

  return (
    <article
      className={`relative rounded-2xl border overflow-hidden transition-transform duration-300 ${styles} ${
        rank === 1 ? 'order-1 md:order-2' : rank === 2 ? 'order-2 md:order-1' : 'order-3'
      }`}
    >
      {/* Volumetric overhead spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 h-36 w-48 rounded-full blur-2xl opacity-45"
        style={{
          background:
            rank === 1 ? '#D9B978' : rank === 2 ? '#B98AE8' : '#E88DAF',
        }}
      />
      <button
        type="button"
        onClick={() => onSelect(artist.id)}
        className="relative block w-full h-44 overflow-hidden bg-[#150E1E] cursor-pointer"
      >
        {artist.image_url ? (
          <img
            src={artist.image_url}
            alt={artist.name}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-top"
          />
        ) : artist.is_couple && artist.partner_images?.[0] ? (
          <img
            src={artist.partner_images[0]}
            alt={artist.name}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-top"
          />
        ) : (
          <div className="h-full w-full vexa-holo-crest flex flex-col items-center justify-center gap-1 text-[#EFD69F]">
            <span className="font-display text-3xl font-bold tracking-wide">
              {getInitials(artist.name)}
            </span>
            <span className="text-[10px] uppercase tracking-[0.16em] text-[#D9B978]/80">
              {getArtistEntryType(artist)}
            </span>
          </div>
        )}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#17121F] via-[#17121F]/65 to-transparent"
        />
        <span
          className={`absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-mono text-[11px] font-bold shadow ${badgeTone}`}
        >
          {rank === 1 && <Crown className="h-3 w-3" aria-hidden="true" />}
          <span>#{rank}</span>
        </span>
      </button>

      <div className="relative p-4 space-y-2.5">
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => onSelect(artist.id)}
            className="block w-full text-left font-display text-xl font-semibold text-[#F1EAF3] hover:text-[#D9B978] truncate cursor-pointer"
          >
            {artist.name}
          </button>
          <p className="text-[11px] vexa-text-muted truncate">
            {COUNTRY_FLAGS[artist.country]} {artist.country} · {artist.category}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--vexa-border)]">
          <div>
            <p className="text-[10px] uppercase tracking-[0.12em] vexa-text-muted">Votes</p>
            <p className="font-mono text-base font-semibold text-[#EFD69F] tabular-nums">
              {votes.toLocaleString()}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onDecorate(artist.id)}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#16A34A]/65 bg-[#174C3A]/85 px-2.5 text-[11px] font-semibold text-[#EFD69F] hover:bg-[#1D5E46] cursor-pointer whitespace-nowrap"
          >
            <span aria-hidden="true">🎄</span>
            <span>3D Tree</span>
          </button>
        </div>
      </div>
    </article>
  );
};

export const LeaderboardsPage: React.FC = () => {
  const {
    artists,
    communities,
    specialEventVotes,
    setSelectedArtistId,
    openTreeForArtist,
    setRoute,
  } = useVexa();
  const [arena, setArena] = useState<ArenaTab>('solo');
  const [extraTab, setExtraTab] = useState<ExtraTab>(null);
  const [region, setRegion] = useState<CountryFilter>('All');

  const arenaCounts = useMemo(() => {
    let solo = 0;
    let group = 0;
    let couple = 0;
    for (const a of artists) {
      const t = getArtistEntryType(a);
      if (t === 'couple') couple += 1;
      else if (t === 'group') group += 1;
      else solo += 1;
    }
    return { solo, group, couple };
  }, [artists]);

  const rankedArtists = useMemo(() => {
    const base = artists.filter((a) => {
      if (getArtistEntryType(a) !== arena) return false;
      if (region === 'All') return true;
      if (region === 'China & Taiwan') return a.country === 'China' || a.country === 'Taiwan';
      return a.country === region;
    });
    return [...base].sort((a, b) => {
      const diff = totalVotesFor(b) - totalVotesFor(a);
      return diff !== 0 ? diff : a.name.localeCompare(b.name);
    });
  }, [artists, arena, region]);

  const podiumTop3 = rankedArtists.slice(0, 3);
  const remaining = rankedArtists.slice(3, 100);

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
    <div className="space-y-7 vexa-page-enter">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#D9B978] inline-flex items-center gap-1.5">
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Season 2026 Standings</span>
          </p>
          <h1 className="mt-1 font-display text-4xl font-semibold">VEXA 100 Arenas</h1>
          <p className="mt-1 text-xs vexa-text-muted">
            Three independent live arenas — every nominee has its own 3D Wishing Tree &amp; Fandom Community.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setExtraTab(extraTab === 'communities' ? null : 'communities')}
            className={`h-9 rounded-lg px-3 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              extraTab === 'communities'
                ? 'bg-[#E88DAF] text-[#17121F]'
                : 'vexa-panel vexa-text-muted hover:text-[var(--vexa-text)]'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>Communities</span>
          </button>
          <button
            type="button"
            onClick={() => setExtraTab(extraTab === 'special' ? null : 'special')}
            className={`h-9 rounded-lg px-3 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              extraTab === 'special'
                ? 'bg-[#B98AE8] text-[#17121F]'
                : 'vexa-panel vexa-text-muted hover:text-[var(--vexa-text)]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Million Vote Moment</span>
          </button>
        </div>
      </header>

      {/* THREE-WAY GLOWING GLASS ARENA SWITCHER */}
      <div
        role="tablist"
        aria-label="VEXA 100 Arena Switcher"
        className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-1.5 rounded-2xl border border-[#D9B978]/35 bg-[#1B1326]/85 backdrop-blur-xl shadow-[0_12px_36px_rgba(0,0,0,0.45)]"
      >
        {(
          [
            {
              id: 'solo' as ArenaTab,
              label: 'Solo Top 100',
              sub: `${arenaCounts.solo} Soloists`,
              activeCls:
                'border-[#D9B978]/85 bg-gradient-to-r from-[#D9B978]/25 via-[#D9B978]/15 to-[#30203C] text-[#EFD69F] shadow-[0_0_24px_rgba(217,185,120,0.28)]',
            },
            {
              id: 'group' as ArenaTab,
              label: 'Groups Arena',
              sub: `${arenaCounts.group} K/T/P/J/C-Pop Groups`,
              activeCls:
                'border-[#B98AE8]/85 bg-gradient-to-r from-[#B98AE8]/28 via-[#B98AE8]/14 to-[#30203C] text-[#DFC4FA] shadow-[0_0_24px_rgba(185,138,232,0.3)]',
            },
            {
              id: 'couple' as ArenaTab,
              label: 'Couples Arena',
              sub: `${arenaCounts.couple} On-Screen Pairs`,
              activeCls:
                'border-[#E88DAF]/85 bg-gradient-to-r from-[#E88DAF]/28 via-[#E88DAF]/14 to-[#30203C] text-[#FBD3E2] shadow-[0_0_24px_rgba(232,141,175,0.28)]',
            },
          ] as const
        ).map((tab) => {
          const isActive = extraTab === null && arena === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setExtraTab(null);
                setArena(tab.id);
              }}
              className={`rounded-xl border px-4 py-3 text-left transition-all cursor-pointer ${
                isActive
                  ? tab.activeCls
                  : 'border-transparent bg-transparent text-[#B7A8C6] hover:bg-[#30203C]/55 hover:text-[#F1EAF3]'
              }`}
            >
              <span className="block font-display text-xl font-semibold leading-tight">
                {tab.label}
              </span>
              <span className="mt-0.5 block text-[11px] opacity-85">{tab.sub}</span>
            </button>
          );
        })}
      </div>

      {extraTab === 'communities' ? (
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
      ) : extraTab === 'special' ? (
        <div className="vexa-panel rounded-2xl divide-y divide-[var(--vexa-border)]">
          {rankedSpecial.length === 0 ? (
            <div className="p-8 text-center text-xs vexa-text-muted space-y-3">
              <p>All nominees start at 0 special-event votes. Cast a ballot in The Million Vote Moment to see standings assemble live.</p>
              <button
                type="button"
                onClick={() => setRoute('vote')}
                className="h-9 rounded-lg bg-[#D9B978] px-4 text-xs font-semibold text-[#17121F] cursor-pointer"
              >
                Go to Vote Hall
              </button>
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
        <>
          {/* Regional Filter Chips */}
          <div className="flex flex-wrap gap-1.5">
            {REGION_FILTERS.map((rf) => (
              <button
                key={rf.id}
                type="button"
                onClick={() => setRegion(rf.id)}
                className={`h-8 rounded-lg px-3 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  region === rf.id
                    ? 'bg-[#D9B978] text-[#17121F]'
                    : 'vexa-panel vexa-text-muted hover:text-[var(--vexa-text)] hover:border-[#D9B978]/45'
                }`}
              >
                {rf.label}
              </button>
            ))}
          </div>

          {/* Independent #1, #2, #3 3D Volumetric Spotlight Podium */}
          {podiumTop3.length > 0 ? (
            <section className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-4 items-end">
              {podiumTop3.map((artist, i) => (
                <PodiumCard
                  key={artist.id}
                  artist={artist}
                  rank={(i + 1) as 1 | 2 | 3}
                  onSelect={(id) => setSelectedArtistId(id)}
                  onDecorate={(id) => openTreeForArtist(id)}
                />
              ))}
            </section>
          ) : (
            <div className="vexa-panel rounded-2xl p-8 text-center text-xs vexa-text-muted">
              No nominees in this region for the selected arena yet. Try switching to All Asia or nominating your favorite!
            </div>
          )}

          {/* Full Standings Table */}
          {remaining.length > 0 && (
            <div className="vexa-panel rounded-2xl divide-y divide-[var(--vexa-border)]">
              {remaining.map((a, idx) => {
                const rank = idx + 4;
                const total = totalVotesFor(a);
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
                      <span className="font-mono text-sm font-semibold w-7 tabular-nums vexa-text-muted">
                        {String(rank).padStart(2, '0')}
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
        </>
      )}
    </div>
  );
};
