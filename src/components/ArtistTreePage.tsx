import React from 'react';
import { ArrowLeft, Share2, Sparkles, Vote } from 'lucide-react';
import { useVexa } from '../context/VexaContext';
import { COUNTRY_FLAGS } from '../types/vexa';
import { ArtistTree3D } from './ArtistTree3D';

export const ArtistTreePage: React.FC = () => {
  const { artists, activeTreeArtistId, setRoute, setSelectedArtistId, pushToast } = useVexa();

  const artist =
    artists.find((a) => a.id === activeTreeArtistId) ||
    artists.find((a) => a.id === 'couple-3') ||
    artists[0];

  if (!artist) {
    return (
      <div className="vexa-panel rounded-2xl p-10 text-center space-y-4">
        <p className="font-display text-3xl">Tree Not Found</p>
        <p className="text-xs vexa-text-muted">Choose an artist to visit their dedicated 3D Wishing Tree.</p>
        <button
          type="button"
          onClick={() => setRoute('discover')}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#D9B978] px-5 text-xs font-semibold text-[#17121F] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Browse All Nominees</span>
        </button>
      </div>
    );
  }

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/tree/${encodeURIComponent(artist.id)}`
      : `https://vexa.app/tree/${encodeURIComponent(artist.id)}`;

  const handleShareTree = async () => {
    const shareText = `Help me fill ${artist.name}'s 3D VEXA Tree before Dec 31! 🎄✨ ${shareUrl}`;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
        pushToast(`Copied ${artist.name}'s 3D Tree share link to rally your fandom!`, 'gold');
        return;
      }
    } catch {
      // fall through
    }
    pushToast(shareText, 'gold');
  };

  return (
    <div className="space-y-4 vexa-page-enter">
      {/* Compact Full-Screen Tree Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setRoute('discover')}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-xs font-semibold hover:border-[#D9B978]/60 cursor-pointer shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-10 w-10 rounded-full overflow-hidden border border-[#D9B978]/60 bg-[#1C1426] shrink-0 flex items-center justify-center">
              {artist.image_url ? (
                <img
                  src={artist.image_url}
                  alt={artist.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <span className="text-lg" aria-hidden="true">🎄</span>
              )}
            </div>
            <div className="min-w-0">
              <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#D9B978]">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                <span>Dedicated 3D Holiday Tree · /tree/{artist.id}</span>
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold leading-tight truncate">
                {artist.name}&apos;s Wishing Tree
                <span className="ml-2 text-sm font-sans font-normal vexa-text-muted">
                  {COUNTRY_FLAGS[artist.country]} {artist.country}
                </span>
              </h1>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleShareTree()}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#D9B978]/55 bg-[#D9B978]/12 px-3.5 text-xs font-semibold text-[#EFD69F] hover:bg-[#D9B978] hover:text-[#17121F] cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Share Tree Link</span>
          </button>
          <button
            type="button"
            onClick={() => setSelectedArtistId(artist.id)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#7DD3FC] px-3.5 text-xs font-bold text-[#000000] hover:bg-[#BAE6FD] cursor-pointer"
          >
            <Vote className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Vote</span>
          </button>
        </div>
      </div>

      {/* True Full-Screen Three.js 3D Artist Tree */}
      <ArtistTree3D artist={artist} fullScreen />
    </div>
  );
};
