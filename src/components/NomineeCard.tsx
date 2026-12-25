import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus, Ticket, Eye, Sparkles } from 'lucide-react';
import { COUNTRY_FLAGS, type Artist, type PhotoTarget } from '../types/vexa';
import { HoloCrest } from './HoloCrest';
import { useVexa } from '../context/VexaContext';

interface NomineeCardProps {
  artist: Artist;
  displayRank: number;
  onVisible: (artistId: string) => void;
  onQuickVote: (artist: Artist) => void;
  onOpenDetail: (artist: Artist) => void;
  onRequestUpload: (artist: Artist, target: PhotoTarget) => void;
  onImageError: (artistId: string, target: PhotoTarget) => void;
  onOpenTree?: (artist: Artist) => void;
}

export const NomineeCard: React.FC<NomineeCardProps> = ({
  artist,
  displayRank,
  onVisible,
  onQuickVote,
  onOpenDetail,
  onRequestUpload,
  onImageError,
  onOpenTree,
}) => {
  const { openTreeForArtist } = useVexa();
  const cardRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const [motion, setMotion] = useState({
    rx: 0,
    ry: 0,
    tx: 0,
    ty: 0,
    sx: 35,
    sy: 25,
    hover: false,
    dragging: false,
  });

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      onVisible(artist.id);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          onVisible(artist.id);
          observer.disconnect();
        }
      },
      { rootMargin: '220px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [artist.id, onVisible]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Allow buttons inside card to receive normal clicks without starting a drag
    if ((e.target as HTMLElement).closest('button')) return;
    dragStartRef.current = { x: e.clientX, y: e.clientY, moved: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setMotion((prev) => ({ ...prev, dragging: true, hover: true }));
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));

    if (dragStartRef.current) {
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      if (Math.hypot(dx, dy) > 6) dragStartRef.current.moved = true;
      const clampedTx = Math.max(-18, Math.min(18, dx * 0.28));
      const clampedTy = Math.max(-16, Math.min(16, dy * 0.28));
      const ry = Math.max(-18, Math.min(18, dx * 0.22));
      const rx = Math.max(-16, Math.min(16, -dy * 0.2));
      setMotion({
        rx,
        ry,
        tx: clampedTx,
        ty: clampedTy,
        sx: Math.round(px * 100),
        sy: Math.round(py * 100),
        hover: true,
        dragging: true,
      });
      return;
    }

    if (e.pointerType !== 'mouse') return;
    setMotion({
      rx: (0.5 - py) * 11,
      ry: (px - 0.5) * 12,
      tx: (px - 0.5) * 5,
      ty: (py - 0.5) * 5 - 3,
      sx: Math.round(px * 100),
      sy: Math.round(py * 100),
      hover: true,
      dragging: false,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>, openOnTap = false) => {
    const wasDrag = dragStartRef.current?.moved ?? false;
    dragStartRef.current = null;
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setMotion({
      rx: 0,
      ry: 0,
      tx: 0,
      ty: 0,
      sx: 35,
      sy: 25,
      hover: false,
      dragging: false,
    });
    if (openOnTap && !wasDrag) {
      onOpenDetail(artist);
    }
  };

  const handlePointerLeave = () => {
    if (dragStartRef.current) return;
    setMotion({
      rx: 0,
      ry: 0,
      tx: 0,
      ty: 0,
      sx: 35,
      sy: 25,
      hover: false,
      dragging: false,
    });
  };

  const totalVotes =
    artist.free_votes + artist.paid_votes + (artist.subscriber_votes ?? 0);
  const p0 = artist.partner_images?.[0] || '';
  const p1 = artist.partner_images?.[1] || '';
  const hasFullCover = Boolean(artist.image_url);
  const hasMissingPhoto = artist.is_couple
    ? !hasFullCover && (!p0 || !p1)
    : !hasFullCover;

  const uploadTarget: PhotoTarget = artist.is_couple
    ? !p0
      ? 'partner0'
      : !p1
        ? 'partner1'
        : 'primary'
    : 'primary';

  const flag = COUNTRY_FLAGS[artist.country];
  const floatDur = `${5.4 + (displayRank % 5) * 0.55}s`;
  const floatDelay = `-${(displayRank % 7) * 0.8}s`;

  return (
    <article
      ref={cardRef}
      className={`vexa-stage-3d vexa-cloud-card group relative flex flex-col pb-3 ${
        motion.dragging ? 'is-dragging z-20' : ''
      }`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {/* Soft floating cloud mist underneath the card */}
      <div
        aria-hidden="true"
        className="vexa-cloud-mist pointer-events-none absolute -bottom-1 inset-x-4 h-10 rounded-full transition-transform duration-300"
        style={{
          transform: motion.hover
            ? `translate3d(${motion.tx * 0.45}px, 4px, 0) scale(1.06)`
            : 'translate3d(0, 0, 0) scale(1)',
        }}
      />

      {/* Continuous gentle floating-on-clouds wrapper */}
      <div
        className="vexa-cloud-float relative"
        style={{
          ['--float-dur' as string]: floatDur,
          ['--float-delay' as string]: floatDelay,
        }}
      >
        {/* Interactive 3D tilt & gentle drag-movable glass card */}
        <div
          onPointerDown={handlePointerDown}
          onPointerUp={(e) => handlePointerUp(e, false)}
          onPointerCancel={(e) => handlePointerUp(e, false)}
          className={`vexa-card-3d vexa-holo-border relative flex flex-col overflow-hidden rounded-2xl vexa-panel p-2.5 select-none ${
            motion.dragging ? 'cursor-grabbing' : 'cursor-grab'
          } hover:border-[#D9B978]/65`}
          style={{
            transform: motion.hover
              ? `translate3d(${motion.tx}px, ${motion.ty}px, 14px) rotateX(${motion.rx}deg) rotateY(${motion.ry}deg)`
              : 'translate3d(0, 0, 0) rotateX(0deg) rotateY(0deg)',
            transition: motion.dragging
              ? 'none'
              : 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 260ms ease, border-color 220ms ease',
            ['--sheen-x' as string]: `${motion.sx}%`,
            ['--sheen-y' as string]: `${motion.sy}%`,
          }}
        >
          {/* Full-Face Floating Portrait Frame (Zero text/gradient blocking faces!) */}
          <div
            role="button"
            tabIndex={0}
            onPointerUp={(e) => {
              e.stopPropagation();
              handlePointerUp(e, true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpenDetail(artist);
              }
            }}
            aria-label={`View profile for ${artist.name}`}
            className="vexa-cloud-frame relative p-1 bg-gradient-to-b from-[#3A2847] via-[#21182C] to-[#17121F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B978]"
          >
            <div className="vexa-cloud-frame-inner relative aspect-[4/4.5] w-full bg-[#1D1528]">
              {artist.is_couple && !hasFullCover ? (
                <div className="grid grid-cols-2 h-full w-full gap-px bg-[#D9B978]/40">
                  <div className="relative h-full w-full overflow-hidden bg-[#1D1528]">
                    {p0 ? (
                      <img
                        src={p0}
                        alt={artist.partners?.[0] || artist.name}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        draggable={false}
                        onError={() => onImageError(artist.id, 'partner0')}
                        className="h-full w-full object-cover object-[50%_14%] transition-transform duration-300 group-hover:scale-[1.04]"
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
                        draggable={false}
                        onError={() => onImageError(artist.id, 'partner1')}
                        className="h-full w-full object-cover object-[50%_14%] transition-transform duration-300 group-hover:scale-[1.04]"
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
              ) : hasFullCover ? (
                <img
                  src={artist.image_url}
                  alt={artist.name}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  draggable={false}
                  onError={() => onImageError(artist.id, 'primary')}
                  className="h-full w-full object-cover object-[50%_14%] transition-transform duration-300 group-hover:scale-[1.04]"
                />
              ) : (
                <HoloCrest name={artist.name} country={artist.country} variant="primary" />
              )}

              {/* Ultra-subtle holographic light sheen only on hover */}
              <div
                aria-hidden="true"
                className="vexa-holo-sheen pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-25"
              />

              {hasMissingPhoto && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRequestUpload(artist, uploadTarget);
                  }}
                  className="absolute right-2.5 bottom-2.5 z-20 inline-flex items-center gap-1 rounded-md bg-[#17121F]/90 px-2 py-1 text-[10px] font-medium text-[#EFD69F] border border-[#D9B978]/50 backdrop-blur-md hover:bg-[#D9B978] hover:text-[#17121F] whitespace-nowrap cursor-pointer"
                >
                  <ImagePlus className="h-3 w-3" aria-hidden="true" />
                  <span>+3 ❤️</span>
                </button>
              )}
            </div>
          </div>

          {/* Artist Name & Info Placed Cleanly BELOW the Photo (Never obscuring faces) */}
          <div className="mt-3 px-1.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-display text-2xl font-semibold leading-tight truncate">
                  {artist.name}
                </h3>
                <p className="mt-0.5 text-[11px] vexa-text-muted truncate">
                  {artist.is_couple && artist.partners
                    ? `${artist.partners[0]} · ${artist.partners[1]}`
                    : `${flag} ${artist.country} · ${artist.category}`}
                </p>
              </div>
              <span className="shrink-0 rounded-md bg-[var(--vexa-surface)] border border-[var(--vexa-border)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#D9B978] tabular-nums">
                #{String(displayRank).padStart(2, '0')}
              </span>
            </div>

            {artist.isFanAdded && (
              <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-[#B98AE8]">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                <span>Fan-Added Nominee</span>
              </p>
            )}
          </div>

          {/* Footer Controls */}
          <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[var(--vexa-border)] px-1.5 pt-2.5">
            <div className="min-w-0">
              <p className="font-mono text-sm font-semibold tabular-nums leading-none">
                {totalVotes.toLocaleString()}
              </p>
              <p className="mt-1 text-[11px] vexa-text-muted truncate">
                {artist.is_couple ? `${flag} ${artist.country}` : 'verified votes'}
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenDetail(artist);
                }}
                aria-label={`Open ${artist.name} profile`}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--vexa-border)] hover:border-[#B98AE8]/60 hover:text-[#B98AE8] transition-colors cursor-pointer"
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickVote(artist);
                }}
                className="vexa-press inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#D9B978] px-3.5 text-xs font-bold uppercase tracking-wider text-[#17121F] hover:bg-[#EFD69F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Vote</span>
              </button>
            </div>
          </div>

          {/* Dedicated 3D Wishing Tree Button on Every Nominee Card */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (onOpenTree) onOpenTree(artist);
              else openTreeForArtist(artist.id);
            }}
            className="vexa-press mt-2 mx-1.5 mb-0.5 inline-flex h-8 w-[calc(100%-0.75rem)] items-center justify-center gap-1.5 rounded-lg border border-[#16A34A]/60 bg-[#174C3A]/85 px-2.5 text-[11px] font-semibold text-[#EFD69F] hover:bg-[#1D5E46] hover:border-[#4ADE80] shadow-[0_3px_12px_rgba(22,163,74,0.22)] transition-colors cursor-pointer"
          >
            <span aria-hidden="true">🎄</span>
            <span>Decorate 3D Tree</span>
          </button>
        </div>
      </div>
    </article>
  );
};
