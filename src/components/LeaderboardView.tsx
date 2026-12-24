import React from 'react';
import { Heart } from 'lucide-react';
import { COUNTRY_FLAGS, type Artist } from '../types/vexa';
import { getInitials } from './HoloCrest';

interface LeaderboardViewProps {
  soloArtists: Artist[];
  couples: Artist[];
  hearts: number;
  onVote: (artistId: string, useHeartBoost?: boolean) => void;
  onOpenDetail: (artist: Artist) => void;
}

const LeaderboardColumn: React.FC<{
  title: string;
  subtitle: string;
  items: Artist[];
  hearts: number;
  onVote: (artistId: string, useHeartBoost?: boolean) => void;
  onOpenDetail: (artist: Artist) => void;
}> = ({ title, subtitle, items, hearts, onVote, onOpenDetail }) => {
  return (
    <section className="flex flex-col">
      <div className="mb-4 flex items-baseline justify-between gap-4 border-b border-[#221F2A] pb-3">
        <h3 className="font-display text-xl font-semibold tracking-tight text-white">
          {title}
        </h3>
        <span className="text-xs text-[#908B9C]">{subtitle}</span>
      </div>

      <div className="divide-y divide-[#1A1822]">
        {items.slice(0, 25).map((artist, idx) => {
          const totalVotes = artist.free_votes + artist.paid_votes;
          const p0 = artist.partner_images?.[0] || '';
          const p1 = artist.partner_images?.[1] || '';
          const flag = COUNTRY_FLAGS[artist.country];

          return (
            <div
              key={artist.id}
              className="flex items-center gap-3.5 py-3 hover:bg-[#121118]/70 px-2 -mx-2 rounded-lg transition-colors"
            >
              <span
                className={`w-7 shrink-0 font-mono text-sm font-medium tabular-nums ${
                  idx === 0
                    ? 'text-[#F5D77A]'
                    : idx === 1
                      ? 'text-[#E5E2DC]'
                      : idx === 2
                        ? 'text-[#E19A72]'
                        : 'text-[#757082]'
                }`}
              >
                {String(idx + 1).padStart(2, '0')}
              </span>

              <button
                type="button"
                onClick={() => onOpenDetail(artist)}
                className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-[#1A1721] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
              >
                {artist.is_couple && !artist.image_url ? (
                  <>
                    <div className="absolute inset-0 vexa-diagonal-left">
                      {p0 ? (
                        <img
                          src={p0}
                          alt={artist.partners?.[0] || artist.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-top"
                        />
                      ) : (
                        <div className="h-full w-full vexa-holo-crest flex items-center justify-center text-[10px] font-semibold text-[#FBE8A6]">
                          {getInitials(artist.partners?.[0] || 'A')}
                        </div>
                      )}
                    </div>
                    <div className="absolute inset-0 vexa-diagonal-right">
                      {p1 ? (
                        <img
                          src={p1}
                          alt={artist.partners?.[1] || artist.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-top"
                        />
                      ) : (
                        <div className="h-full w-full vexa-holo-crest-alt flex items-center justify-center text-[10px] font-semibold text-[#FBCFE8]">
                          {getInitials(artist.partners?.[1] || 'B')}
                        </div>
                      )}
                    </div>
                    <div className="pointer-events-none absolute inset-0 vexa-diagonal-seam" />
                  </>
                ) : artist.image_url ? (
                  <img
                    src={artist.image_url}
                    alt={artist.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="h-full w-full vexa-holo-crest flex items-center justify-center font-display text-xs font-semibold text-[#FBE8A6]">
                    {getInitials(artist.name)}
                  </div>
                )}
              </button>

              <button
                type="button"
                onClick={() => onOpenDetail(artist)}
                className="min-w-0 flex-1 text-left cursor-pointer"
              >
                <p className="text-sm font-semibold text-[#F4F3EF] truncate hover:text-[#F5D77A] transition-colors">
                  {artist.name}
                </p>
                <p className="text-xs text-[#8D8899] truncate">
                  {flag} {artist.country} · {artist.category}
                </p>
              </button>

              <span className="font-mono text-xs sm:text-sm font-medium text-[#E5E2DC] tabular-nums shrink-0">
                {totalVotes.toLocaleString()}
              </span>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onVote(artist.id, true)}
                  disabled={hearts < 1}
                  aria-label={`Boost ${artist.name} with 1 Heart`}
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors ${
                    hearts >= 1
                      ? 'border-[#E11D74]/40 bg-[#E11D74]/12 text-[#F9A8D4] hover:bg-[#E11D74] hover:text-white cursor-pointer'
                      : 'border-[#25222D] text-[#5C5766] cursor-not-allowed'
                  }`}
                >
                  <Heart className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onVote(artist.id, false)}
                  className="inline-flex h-8 items-center rounded-md bg-[#F4F3EF] px-2.5 text-xs font-semibold text-[#09090C] hover:bg-[#E9C967] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Vote
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  soloArtists,
  couples,
  hearts,
  onVote,
  onOpenDetail,
}) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14">
      <LeaderboardColumn
        title="Solo & Groups Top 25"
        subtitle="Ranked by total votes"
        items={soloArtists}
        hearts={hearts}
        onVote={onVote}
        onOpenDetail={onOpenDetail}
      />
      <LeaderboardColumn
        title="On-Screen Couples Top 25"
        subtitle="Ranked by total votes"
        items={couples}
        hearts={hearts}
        onVote={onVote}
        onOpenDetail={onOpenDetail}
      />
    </div>
  );
};
