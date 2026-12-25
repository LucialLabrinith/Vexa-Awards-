import React, { useEffect, useState } from 'react';
import { X, ImagePlus, RefreshCw, Award, Mail, Ticket, Heart, Share2, Trees } from 'lucide-react';
import { COUNTRY_FLAGS } from '../types/vexa';
import { useVexa } from '../context/VexaContext';
import { HoloCrest } from './HoloCrest';
import { ArtistTree3D } from './ArtistTree3D';
import { NomineeSharePosterModal } from './NomineeSharePoster';

export const NomineeModal: React.FC = () => {
  const {
    artists,
    selectedArtistId,
    setSelectedArtistId,
    hydrateArtist,
    requestPhotoUpload,
    handleImageError,
    castVote,
    wallet,
    letters,
    isLettersRevealed,
    letterRevealDate,
    openTreeForArtist,
    setRoute,
    pushToast,
  } = useVexa();

  const artist = artists.find((a) => a.id === selectedArtistId) || null;
  const [modalTab, setModalTab] = useState<'profile' | 'tree'>('profile');
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    setModalTab('profile');
    setShareOpen(false);
  }, [selectedArtistId]);

  useEffect(() => {
    if (!artist) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedArtistId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [artist, setSelectedArtistId]);

  if (!artist) return null;

  const sameGroup = artists
    .filter((a) => a.is_couple === artist.is_couple)
    .sort((a, b) => b.free_votes + b.paid_votes - (a.free_votes + a.paid_votes));
  const displayRank = sameGroup.findIndex((a) => a.id === artist.id) + 1;

  const p0 = artist.partner_images?.[0] || '';
  const p1 = artist.partner_images?.[1] || '';
  const hasFullCover = Boolean(artist.image_url);
  const flag = COUNTRY_FLAGS[artist.country];

  const artistLetters = letters.filter(
    (l) => l.artistId === artist.id && l.status === 'Approved' && l.privacy !== 'private'
  );

  const handleVoteTicket = (type: 'hearts' | 'free' | 'purchased' | 'subscriber') => {
    castVote({
      artistId: artist.id,
      categoryId: artist.is_couple ? 'fav-couple' : 'fav-solo',
      categoryName: artist.is_couple ? 'Favourite On-Screen Couple' : 'Favourite Solo Artist',
      ticketType: type,
      amount: 1,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="vexa-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0F0B15]/82 backdrop-blur-md"
      onClick={() => setSelectedArtistId(null)}
    >
      <div
        className="relative w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-2xl vexa-panel-gold shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setSelectedArtistId(null)}
          aria-label="Close nominee profile"
          className="absolute right-3.5 top-3.5 z-30 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#17121F]/80 text-[#F1EAF3] border border-[#D9B978]/35 hover:bg-[#30203C] transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Profile / 3D Wishing Tree Tab Bar */}
        <div className="flex items-center gap-2 border-b border-[var(--vexa-border)] px-6 pt-4 pb-3 pr-16">
          <button
            type="button"
            onClick={() => setModalTab('profile')}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold cursor-pointer ${
              modalTab === 'profile'
                ? 'bg-[#D9B978] text-[#17121F]'
                : 'border border-[var(--vexa-border)] vexa-text-muted hover:text-[var(--vexa-text)]'
            }`}
          >
            <Award className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Profile &amp; Vote</span>
          </button>
          <button
            type="button"
            onClick={() => setModalTab('tree')}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold cursor-pointer ${
              modalTab === 'tree'
                ? 'bg-[#D9B978] text-[#17121F]'
                : 'border border-[var(--vexa-border)] vexa-text-muted hover:text-[var(--vexa-text)]'
            }`}
          >
            <Trees className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{artist.name}&apos;s 3D Wishing Tree</span>
          </button>
        </div>

        {modalTab === 'tree' ? (
          <div className="p-5 sm:p-6">
            <ArtistTree3D artist={artist} compact />
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-12">
        {/* Left Portrait */}
        <div className="relative md:col-span-5 aspect-[4/5] md:aspect-auto md:min-h-[480px] bg-[#1C1426] overflow-hidden">
          {artist.is_couple && !hasFullCover ? (
            <>
              <div className="absolute inset-0 vexa-diagonal-left overflow-hidden">
                {p0 ? (
                  <img
                    src={p0}
                    alt={artist.partners?.[0] || artist.name}
                    referrerPolicy="no-referrer"
                    onError={() => handleImageError(artist.id, 'partner0')}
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
              <div className="absolute inset-0 vexa-diagonal-right overflow-hidden">
                {p1 ? (
                  <img
                    src={p1}
                    alt={artist.partners?.[1] || artist.name}
                    referrerPolicy="no-referrer"
                    onError={() => handleImageError(artist.id, 'partner1')}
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
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 vexa-diagonal-seam opacity-90"
              />
            </>
          ) : hasFullCover ? (
            <img
              src={artist.image_url}
              alt={artist.name}
              referrerPolicy="no-referrer"
              onError={() => handleImageError(artist.id, 'primary')}
              className="h-full w-full object-cover object-top"
            />
          ) : (
            <HoloCrest name={artist.name} country={artist.country} variant="primary" />
          )}
        </div>

        {/* Right Details */}
        <div className="md:col-span-7 flex flex-col justify-between p-6 sm:p-8 gap-6">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#D9B978] font-medium">
              <Award className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="font-mono tabular-nums">Rank #{displayRank}</span>
              <span aria-hidden="true">·</span>
              <span>{artist.category}</span>
            </div>

            <h2
              id="vexa-modal-title"
              className="mt-2 font-display text-4xl font-semibold leading-tight"
            >
              {artist.name}
            </h2>

            <p className="mt-1 text-sm vexa-text-muted">
              {flag} {artist.country}
              {artist.work_note ? ` · ${artist.work_note}` : ''}
            </p>

            {/* Audited Vote Breakdown */}
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 border-y border-[var(--vexa-border)] py-4">
              <div>
                <p className="text-[11px] vexa-text-muted">Free votes</p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums">
                  {artist.free_votes.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-[11px] vexa-text-muted">Paid tickets</p>
                <p className="mt-1 font-mono text-lg font-semibold text-[#D9B978] tabular-nums">
                  {artist.paid_votes.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-[11px] vexa-text-muted">Subscriber</p>
                <p className="mt-1 font-mono text-lg font-semibold text-[#B98AE8] tabular-nums">
                  {(artist.subscriber_votes ?? 0).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-[11px] vexa-text-muted">Promo event</p>
                <p className="mt-1 font-mono text-lg font-semibold text-[#E88DAF] tabular-nums">
                  {(artist.promo_votes ?? 0).toLocaleString()}
                </p>
              </div>
            </div>

            {/* Community Photo Upload Slots */}
            <div className="mt-5">
              <p className="text-xs font-medium vexa-text-muted mb-2.5">
                Community portraits · Reviewed in Admin before awarding +3 Hearts
              </p>
              <div className="flex flex-wrap gap-2">
                {artist.is_couple && artist.partners ? (
                  <>
                    <button
                      type="button"
                      onClick={() => requestPhotoUpload(artist, 'partner0')}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--vexa-border)] px-3 text-xs font-medium hover:border-[#D9B978]/60 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{p0 ? 'Replace' : 'Upload'} {artist.partners[0]}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => requestPhotoUpload(artist, 'partner1')}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--vexa-border)] px-3 text-xs font-medium hover:border-[#D9B978]/60 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{p1 ? 'Replace' : 'Upload'} {artist.partners[1]}</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => requestPhotoUpload(artist, 'primary')}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D9B978]/50 px-3 text-xs font-medium text-[#D9B978] hover:bg-[#D9B978] hover:text-[#17121F] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Upload Photo (+3 ❤️)</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    void hydrateArtist(artist.id, true);
                    pushToast(`Refetching Wikipedia portrait for ${artist.name}…`, 'orchid');
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--vexa-border)] px-3 text-xs font-medium vexa-text-muted hover:text-[var(--vexa-text)] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Refetch Wikipedia</span>
                </button>
              </div>
            </div>

            {/* Public Letters Preview */}
            <div className="mt-5">
              <div className="flex items-center justify-between gap-2 mb-2">
                <p className="text-xs font-semibold">
                  Letters to {artist.name} ({artistLetters.length})
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedArtistId(null);
                    setRoute('letters');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#E88DAF] hover:underline cursor-pointer whitespace-nowrap"
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Write a letter</span>
                </button>
              </div>
              {artistLetters.length === 0 ? (
                <p className="text-xs vexa-text-muted">
                  No approved public letters yet. Be the first fan to write one.
                </p>
              ) : (
                <div className="space-y-2">
                  {artistLetters.slice(0, 2).map((l) => (
                    <div
                      key={l.id}
                      className="rounded-lg bg-[var(--vexa-surface)] p-3 border border-[var(--vexa-border)]"
                    >
                      {isLettersRevealed ? (
                        <>
                          <p className="font-display text-base font-semibold">{l.title}</p>
                          <p className="mt-0.5 text-xs vexa-text-muted line-clamp-2">{l.body}</p>
                        </>
                      ) : (
                        <>
                          <p className="font-display text-base font-semibold text-[#EFD69F]">
                            🔒 Sealed Fan Letter
                          </p>
                          <p className="mt-0.5 text-xs italic vexa-text-muted">
                            Unlocks on Dec 31st ({new Date(letterRevealDate).toLocaleDateString()})
                          </p>
                        </>
                      )}
                      <p className="mt-1 text-[11px] text-[#D9B978]">
                        {l.privacy === 'anonymous' ? 'Anonymous Fan' : l.signature}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Vote & Share Actions */}
          <div className="space-y-2.5 pt-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleVoteTicket('hearts')}
                disabled={wallet.hearts < 1}
                className="flex-1 min-w-[140px] h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-[#E88DAF] text-[#17121F] text-xs font-semibold hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
              >
                <Heart className="h-4 w-4" aria-hidden="true" />
                <span>Vote 1 Heart ({wallet.hearts})</span>
              </button>
              <button
                type="button"
                onClick={() => handleVoteTicket('free')}
                disabled={wallet.freeTickets < 1}
                className="flex-1 min-w-[140px] h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-[#D9B978] text-[#17121F] text-xs font-semibold hover:bg-[#EFD69F] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
              >
                <Ticket className="h-4 w-4" aria-hidden="true" />
                <span>Free Ticket ({wallet.freeTickets})</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleVoteTicket('purchased')}
                disabled={wallet.purchasedTickets < 1}
                className="flex-1 min-w-[110px] h-9 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#B98AE8]/50 bg-[#B98AE8]/12 text-[#B98AE8] text-xs font-semibold hover:bg-[#B98AE8] hover:text-[#17121F] disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                <span>Paid ({wallet.purchasedTickets})</span>
              </button>
              <button
                type="button"
                onClick={() => handleVoteTicket('subscriber')}
                disabled={wallet.subscriberAllowance < 1}
                className="flex-1 min-w-[110px] h-9 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E88DAF]/50 bg-[#E88DAF]/12 text-[#E88DAF] text-xs font-semibold hover:bg-[#E88DAF] hover:text-[#17121F] disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                <span>Patron ({wallet.subscriberAllowance})</span>
              </button>
              <button
                type="button"
                onClick={() => setShareOpen(true)}
                className="flex-1 min-w-[150px] h-9 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D9B978]/55 text-[#EFD69F] text-xs font-semibold hover:bg-[#D9B978] hover:text-[#17121F] cursor-pointer whitespace-nowrap"
              >
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Share Poster on X</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = artist.id;
                  setSelectedArtistId(null);
                  openTreeForArtist(id);
                }}
                className="w-full h-10 inline-flex items-center justify-center gap-2 rounded-xl border border-[#16A34A]/70 bg-gradient-to-r from-[#174C3A] to-[#1D5E46] text-[#EFD69F] text-xs font-bold hover:brightness-110 shadow-[0_6px_18px_rgba(22,163,74,0.28)] cursor-pointer"
              >
                <span aria-hidden="true">🎄</span>
                <span>Decorate {artist.name}&apos;s Full-Screen 3D Tree</span>
              </button>
            </div>
          </div>
        </div>
        </div>
        )}
      </div>
      <NomineeSharePosterModal artist={shareOpen ? artist : null} onClose={() => setShareOpen(false)} />
    </div>
  );
};
