import React, { useMemo, useState } from 'react';
import { Search, ArrowUpDown, RefreshCw, Download, Plus } from 'lucide-react';
import { useVexa } from '../context/VexaContext';
import {
  COUNTRY_FILTERS,
  type CountryFilter,
  type DiscoveryTab,
  type SortOption,
  type Artist,
} from '../types/vexa';
import { NomineeCard } from './NomineeCard';
import { AddArtistModal } from './AddArtistModal';

function matchesCountry(artist: Artist, filter: CountryFilter): boolean {
  if (filter === 'All') return true;
  if (filter === 'China & Taiwan') {
    return artist.country === 'China' || artist.country === 'Taiwan';
  }
  return artist.country === filter;
}

function isMissingPhoto(artist: Artist): boolean {
  if (artist.is_couple) {
    if (artist.image_url) return false;
    return !(artist.partner_images?.[0] && artist.partner_images?.[1]);
  }
  return !artist.image_url;
}

export const DiscoveryPage: React.FC = () => {
  const {
    artists,
    hydrateArtist,
    setSelectedArtistId,
    requestPhotoUpload,
    handleImageError,
    retryMissingPortraits,
    isRetryingMissing,
    exportSeedJson,
  } = useVexa();

  const [tab, setTab] = useState<DiscoveryTab>('solo');
  const [countryFilter, setCountryFilter] = useState<CountryFilter>('All');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortOption>('votes');
  const [visibleCount, setVisibleCount] = useState<number>(24);
  const [showAddArtist, setShowAddArtist] = useState(false);

  const soloCount = useMemo(() => artists.filter((a) => !a.is_couple && !a.is_group).length, [artists]);
  const groupCount = useMemo(() => artists.filter((a) => a.is_group).length, [artists]);
  const coupleCount = useMemo(() => artists.filter((a) => a.is_couple).length, [artists]);

  const hydratedTotal = useMemo(
    () => artists.filter((a) => !isMissingPhoto(a)).length,
    [artists]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = artists.filter((a) => {
      if (tab === 'solo' && (a.is_couple || a.is_group)) return false;
      if (tab === 'groups' && !a.is_group) return false;
      if (tab === 'couples' && !a.is_couple) return false;
      if (!matchesCountry(a, countryFilter)) return false;
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.country.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        (a.work_note || '').toLowerCase().includes(q) ||
        (a.partners || []).some((p) => p.toLowerCase().includes(q))
      );
    });

    if (sort === 'votes') {
      return [...list].sort(
        (a, b) => b.free_votes + b.paid_votes - (a.free_votes + a.paid_votes)
      );
    }
    if (sort === 'az') return [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'needs-photo') {
      return [...list].sort((a, b) => {
        const ma = isMissingPhoto(a) ? 0 : 1;
        const mb = isMissingPhoto(b) ? 0 : 1;
        if (ma !== mb) return ma - mb;
        return a.rank - b.rank;
      });
    }
    return [...list].sort((a, b) => a.rank - b.rank);
  }, [artists, tab, countryFilter, search, sort]);

  return (
    <div className="space-y-6 vexa-page-enter">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#D9B978]">Official 2026 Nominee Archive</p>
          <h1 className="mt-1 font-display text-4xl font-semibold">Artist &amp; Couple Discovery</h1>
          <p className="mt-1 text-xs vexa-text-muted tabular-nums">
            {hydratedTotal} / {artists.length} portraits hydrated via 600px MediaWiki Action API · Thailand, South Korea, China/Taiwan, Japan, Philippines &amp; Indonesia
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAddArtist(true)}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#B98AE8]/55 bg-[#B98AE8]/14 px-3.5 text-xs font-semibold text-[#B98AE8] hover:bg-[#B98AE8] hover:text-[#17121F] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Artist</span>
          </button>
          <button
            type="button"
            onClick={() => void retryMissingPortraits()}
            disabled={isRetryingMissing}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[var(--vexa-border)] px-3.5 text-xs font-medium hover:border-[#D9B978]/50 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRetryingMissing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{isRetryingMissing ? 'Fetching…' : 'Refetch Missing'}</span>
          </button>
          <button
            type="button"
            onClick={exportSeedJson}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#D9B978] px-3.5 text-xs font-semibold text-[#17121F] hover:bg-[#EFD69F] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export JSON</span>
          </button>
        </div>
      </header>

      {/* Tabs & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[var(--vexa-border)] pb-4">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--vexa-surface)] border border-[var(--vexa-border)] w-fit">
          <button
            type="button"
            onClick={() => {
              setTab('solo');
              setVisibleCount(24);
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'solo' ? 'bg-[#D9B978] text-[#17121F]' : 'vexa-text-muted hover:text-[var(--vexa-text)]'
            }`}
          >
            Solo Artists ({soloCount})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('groups');
              setVisibleCount(24);
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'groups' ? 'bg-[#D9B978] text-[#17121F]' : 'vexa-text-muted hover:text-[var(--vexa-text)]'
            }`}
          >
            K-Pop Groups ({groupCount})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('couples');
              setVisibleCount(24);
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'couples' ? 'bg-[#D9B978] text-[#17121F]' : 'vexa-text-muted hover:text-[var(--vexa-text)]'
            }`}
          >
            On-Screen Couples ({coupleCount})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="relative flex-1 sm:flex-none sm:w-64">
            <span className="sr-only">Search nominees</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 vexa-text-muted" aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, partner, drama…"
              className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-bg-elevated)] pl-9 pr-3 text-xs focus:border-[#D9B978] focus:outline-none"
            />
          </label>
          <div className="relative">
            <ArrowUpDown className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 vexa-text-muted" aria-hidden="true" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortOption)}
              className="h-10 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-bg-elevated)] pl-8 pr-6 text-xs focus:border-[#D9B978] focus:outline-none cursor-pointer"
            >
              <option value="votes">Most Popular</option>
              <option value="rank">Seed Order</option>
              <option value="needs-photo">Needs Photo</option>
              <option value="az">Alphabetical</option>
            </select>
          </div>
        </div>
      </div>

      {/* Country Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {COUNTRY_FILTERS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                setCountryFilter(c);
                setVisibleCount(24);
              }}
              className={`h-8 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                countryFilter === c
                  ? 'bg-[#B98AE8]/20 text-[#B98AE8] border border-[#B98AE8]/50'
                  : 'vexa-text-muted border border-transparent hover:bg-[var(--vexa-surface)]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <span className="text-xs vexa-text-muted tabular-nums">
          Showing {Math.min(visibleCount, filtered.length)} of {filtered.length} nominees
        </span>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="vexa-panel rounded-2xl py-16 px-4 text-center space-y-3">
          <p className="font-display text-2xl">Can&apos;t find your fave?</p>
          <p className="text-xs vexa-text-muted max-w-md mx-auto">
            Add them to VEXA in 10 seconds — <strong>100% FREE (0 ❤️ Hearts)</strong>, with an instant dedicated 3D Wishing Tree!
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowAddArtist(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#B98AE8] px-5 text-xs font-bold text-[#17121F] hover:opacity-90 cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>+ Add Your Artist (Free)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCountryFilter('All');
              }}
              className="h-10 rounded-lg border border-[var(--vexa-border)] px-4 text-xs font-semibold hover:border-[#D9B978] cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filtered.slice(0, visibleCount).map((artist, idx) => (
              <NomineeCard
                key={artist.id}
                artist={artist}
                displayRank={idx + 1}
                onVisible={(id) => void hydrateArtist(id)}
                onQuickVote={() => setSelectedArtistId(artist.id)}
                onOpenDetail={(a) => setSelectedArtistId(a.id)}
                onRequestUpload={requestPhotoUpload}
                onImageError={handleImageError}
              />
            ))}
          </div>
          {visibleCount < filtered.length && (
            <div className="pt-4 flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 24)}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#D9B978]/50 bg-[#D9B978]/12 px-6 text-xs font-semibold text-[#D9B978] hover:bg-[#D9B978] hover:text-[#17121F] transition-colors cursor-pointer"
              >
                <span>
                  Load More Nominees ({filtered.length - visibleCount} remaining)
                </span>
              </button>
            </div>
          )}
        </>
      )}

      <AddArtistModal
        open={showAddArtist}
        onClose={() => setShowAddArtist(false)}
        onAdded={(artist) => {
          setTab(artist.is_couple ? 'couples' : artist.is_group ? 'groups' : 'solo');
          setSort('rank');
          setSearch(artist.name);
        }}
      />
    </div>
  );
};
