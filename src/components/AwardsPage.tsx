import React, { useMemo, useState } from 'react';
import { Award, ArrowLeft, Calendar, ShieldCheck, Ticket } from 'lucide-react';
import { useVexa } from '../context/VexaContext';
import type { Artist, AwardCategory } from '../types/vexa';
import { NomineeCard } from './NomineeCard';
import { VexaAwardsEmblem } from './VexaLogo';
import { FramedVoteButton } from './FramedVoteButton';

function filterNomineesForCategory(artists: Artist[], cat: AwardCategory): Artist[] {
  switch (cat.filter) {
    case 'couple':
      return artists.filter((a) => a.is_couple);
    case 'group':
      return artists.filter((a) => a.is_group);
    case 'actor':
      return artists.filter(
        (a) => !a.is_couple && !a.is_group && /actor/i.test(a.category)
      );
    case 'actress':
      return artists.filter(
        (a) => !a.is_couple && !a.is_group && /actress/i.test(a.category)
      );
    case 'solo':
      return artists.filter(
        (a) =>
          !a.is_couple &&
          !a.is_group &&
          /singer|vocalist|rapper|soloist|idol/i.test(a.category)
      );
    case 'rising':
      return artists.slice(10, 30);
    default:
      return artists.slice(0, 24);
  }
}

export const AwardsPage: React.FC = () => {
  const {
    categories,
    artists,
    hydrateArtist,
    setSelectedArtistId,
    requestPhotoUpload,
    handleImageError,
    setRoute,
    setActiveCategoryFilter,
  } = useVexa();

  const [selectedCatId, setSelectedCatId] = useState<string | null>(null);
  const selectedCat = categories.find((c) => c.id === selectedCatId) || null;

  const nominees = useMemo(() => {
    if (!selectedCat) return [];
    return filterNomineesForCategory(artists, selectedCat).sort((a, b) => {
      const diff =
        b.free_votes + b.paid_votes + (b.subscriber_votes ?? 0) -
        (a.free_votes + a.paid_votes + (a.subscriber_votes ?? 0));
      return diff !== 0 ? diff : a.name.localeCompare(b.name);
    });
  }, [artists, selectedCat]);

  if (selectedCat) {
    return (
      <div className="space-y-6 vexa-page-enter">
        <button
          type="button"
          onClick={() => setSelectedCatId(null)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D9B978] hover:underline cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to all categories</span>
        </button>

        <div className="vexa-panel-gold rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-[#D9B978]">
              {selectedCat.campaignStatus} · {selectedCat.startDate} – {selectedCat.endDate}
            </p>
            <h1 className="mt-2 font-display text-4xl font-semibold">
              {selectedCat.title}
            </h1>
            <p className="mt-2 max-w-[60ch] text-sm vexa-text-muted">
              {selectedCat.description}
            </p>
            <p className="mt-3 flex items-center gap-2 text-xs text-[#B98AE8]">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{selectedCat.rules}</span>
            </p>
          </div>
          {selectedCat.campaignStatus === 'Active' && (
            <button
              type="button"
              onClick={() => {
                setActiveCategoryFilter(selectedCat.id);
                setRoute('vote');
              }}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#D9B978] px-5 text-xs font-semibold text-[#17121F] hover:bg-[#EFD69F] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Ticket className="h-4 w-4" aria-hidden="true" />
              <span>Open Voting Booth</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {nominees.slice(0, 48).map((artist, idx) => (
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
      </div>
    );
  }

  return (
    <div className="space-y-8 vexa-page-enter">
      <section className="vexa-panel-gold rounded-2xl p-7 sm:p-9 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-5">
          <VexaAwardsEmblem className="hidden sm:block h-16 w-16 shrink-0" />
          <div>
            <p className="text-xs font-medium text-[#D9B978]">Official Season 2026</p>
            <h1 className="mt-1 font-display text-4xl font-semibold">
              VEXA Asian Entertainment Awards
            </h1>
            <p className="mt-2 max-w-[58ch] text-sm vexa-text-muted">
              Standard voting campaigns run for 31 days. Every nominee starts at 0 votes and
              assembles by verified ranking as votes arrive. Free votes, purchased tickets,
              subscriber allowances, and special event bonuses are audited separately.
            </p>
          </div>
        </div>
        <FramedVoteButton
          variant="compact"
          label="Go to Voting"
          subtitle="Cast your ballot"
          onClick={() => setRoute('vote')}
          className="shrink-0"
        />
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {categories.map((cat) => (
          <article
            key={cat.id}
            className="vexa-panel rounded-2xl p-6 flex flex-col justify-between gap-5 hover:border-[#D9B978]/50 transition-colors"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span
                  className={
                    cat.campaignStatus === 'Active'
                      ? 'text-[#D9B978] font-medium'
                      : cat.campaignStatus === 'Upcoming'
                        ? 'text-[#B98AE8] font-medium'
                        : 'vexa-text-muted'
                  }
                >
                  {cat.campaignStatus}
                </span>
                <span className="inline-flex items-center gap-1 vexa-text-muted">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{cat.endDate}</span>
                </span>
              </div>
              <h2 className="mt-3 font-display text-2xl font-semibold leading-snug">
                {cat.title}
              </h2>
              <p className="mt-2 text-xs leading-relaxed vexa-text-muted">
                {cat.description}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedCatId(cat.id)}
              className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] text-xs font-semibold hover:border-[#D9B978]/60 hover:text-[#D9B978] transition-colors cursor-pointer"
            >
              View Nominees &amp; Rules
            </button>
          </article>
        ))}
      </section>
    </div>
  );
};
