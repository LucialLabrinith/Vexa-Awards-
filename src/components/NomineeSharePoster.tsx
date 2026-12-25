import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Copy, Download, Share2, X } from 'lucide-react';
import { COUNTRY_FLAGS, type Artist } from '../types/vexa';
import { useVexa } from '../context/VexaContext';

interface NomineeSharePosterModalProps {
  artist: Artist | null;
  onClose: () => void;
}

export function buildVoteShareUrl(artistId?: string): string {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://vexa-awards.app';
  return artistId ? `${origin}/?nominee=${encodeURIComponent(artistId)}` : origin;
}

export function buildXShareIntentUrl(artist: Artist, shareUrl: string): string {
  const handle = artist.name.replace(/\s+/g, '');
  const text = `I just voted for ${artist.name} (${COUNTRY_FLAGS[artist.country]} ${artist.country}) at the VEXA 2026 Awards! 🏆❤️\n\nSend your Hearts & hang a locked letter on their 3D Wishing Tree before Dec 31! ✨\n\n#VEXAAwards #${handle} #VoteFor${handle}`;
  return `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}`;
}

export const NomineeSharePosterModal: React.FC<NomineeSharePosterModalProps> = ({
  artist,
  onClose,
}) => {
  const { pushToast, performDailyShare } = useVexa();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [posterReady, setPosterReady] = useState(false);

  const shareUrl = artist ? buildVoteShareUrl(artist.id) : '';
  const xIntentUrl = artist ? buildXShareIntentUrl(artist, shareUrl) : '';

  const drawPoster = useCallback(async (target: Artist) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = 1080;
    const h = 1350;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Luxury plum-gold background gradient
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#140E21');
    bg.addColorStop(0.5, '#251734');
    bg.addColorStop(1, '#120B1C');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle radial spotlight
    const spot = ctx.createRadialGradient(w / 2, 420, 40, w / 2, 420, 560);
    spot.addColorStop(0, 'rgba(217, 185, 120, 0.25)');
    spot.addColorStop(1, 'rgba(217, 185, 120, 0)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, w, h);

    // Double gold border frame
    ctx.strokeStyle = 'rgba(217, 185, 120, 0.85)';
    ctx.lineWidth = 6;
    ctx.strokeRect(42, 42, w - 84, h - 84);
    ctx.strokeStyle = 'rgba(239, 214, 159, 0.4)';
    ctx.lineWidth = 2;
    ctx.strokeRect(60, 60, w - 120, h - 120);

    // Top branding
    ctx.fillStyle = '#EFD69F';
    ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('V E X A   2 0 2 6   A W A R D S', w / 2, 132);

    ctx.fillStyle = '#E88DAF';
    ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('OFFICIAL VOTING POSTER', w / 2, 174);

    // Try drawing nominee portrait inside gold frame
    const imgUrl = target.image_url || target.partner_images?.[0] || '';
    const boxX = 190;
    const boxY = 225;
    const boxW = 700;
    const boxH = 660;

    ctx.fillStyle = '#1B1328';
    ctx.fillRect(boxX, boxY, boxW, boxH);

    if (imgUrl) {
      try {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('img'));
          img.src = imgUrl;
        });
        ctx.save();
        ctx.beginPath();
        ctx.rect(boxX, boxY, boxW, boxH);
        ctx.clip();
        const scale = Math.max(boxW / img.width, boxH / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, boxX + (boxW - dw) / 2, boxY + (boxH - dh) / 4, dw, dh);
        ctx.restore();
      } catch {
        // Fallback monogram if CORS blocks portrait export
        ctx.fillStyle = '#D9B978';
        ctx.font = '700 180px "Cormorant Garamond", serif';
        ctx.fillText(target.name.slice(0, 2).toUpperCase(), w / 2, boxY + 390);
      }
    } else {
      ctx.fillStyle = '#D9B978';
      ctx.font = '700 180px "Cormorant Garamond", serif';
      ctx.fillText(target.name.slice(0, 2).toUpperCase(), w / 2, boxY + 390);
    }

    ctx.strokeStyle = '#D9B978';
    ctx.lineWidth = 5;
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    // Nominee Name
    ctx.fillStyle = '#F7F1FA';
    ctx.font = '700 76px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(target.name, w / 2, 985);

    ctx.fillStyle = '#EFD69F';
    ctx.font = '500 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`${COUNTRY_FLAGS[target.country]} ${target.country}  ·  ${target.category}`, w / 2, 1040);

    // Bold CTA band
    ctx.fillStyle = '#D9B978';
    ctx.fillRect(210, 1090, w - 420, 92);
    ctx.fillStyle = '#17121F';
    ctx.font = '700 38px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('VOTE NOW WITH HEARTS ❤️', w / 2, 1149);

    ctx.fillStyle = 'rgba(233,227,220,0.85)';
    ctx.font = '400 22px "IBM Plex Mono", monospace';
    ctx.fillText(buildVoteShareUrl(target.id).slice(0, 62), w / 2, 1245);

    setPosterReady(true);
  }, []);

  useEffect(() => {
    if (!artist) return;
    setPosterReady(false);
    void drawPoster(artist);
  }, [artist, drawPoster]);

  if (!artist) return null;

  const handleDownloadPoster = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const link = document.createElement('a');
      link.download = `VEXA-Vote-${artist.name.replace(/\s+/g, '-')}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      pushToast(`Downloaded voting poster for ${artist.name}! Attach it to your X post.`, 'gold');
    } catch {
      pushToast('Could not export portrait due to image CORS rules.', 'rose');
    }
  };

  const handleCopyMessage = async () => {
    const msg = `I just voted for ${artist.name} (${COUNTRY_FLAGS[artist.country]} ${artist.country}) at the VEXA 2026 Awards! 🏆❤️\nVote here: ${shareUrl}\n#VEXAAwards #${artist.name.replace(/\s+/g, '')}`;
    try {
      await navigator.clipboard.writeText(msg);
      pushToast('Copied voting message & link!', 'gold');
    } catch {
      pushToast('Copy blocked — please select the URL manually.', 'rose');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#0A0712]/86 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Share voting poster for ${artist.name}`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="vexa-panel-gold w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl p-6 space-y-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold text-[#D9B978] inline-flex items-center gap-1.5">
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Ready-to-Post X Message &amp; Voting Poster</span>
            </p>
            <h3 className="mt-1 font-display text-3xl font-semibold">
              Rally Votes for {artist.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg border border-[var(--vexa-border)] flex items-center justify-center cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          <div className="md:col-span-6 flex justify-center">
            <canvas
              ref={canvasRef}
              className="w-full max-w-[270px] rounded-xl border border-[#D9B978]/50 shadow-xl"
            />
          </div>

          <div className="md:col-span-6 space-y-3 text-xs">
            <div className="rounded-xl bg-[var(--vexa-surface)] border border-[var(--vexa-border)] p-3.5 space-y-1.5">
              <p className="font-semibold text-[#EFD69F]">Direct Voting URL</p>
              <p className="font-mono text-[11px] break-all vexa-text-muted">{shareUrl}</p>
            </div>

            <div className="rounded-xl bg-[var(--vexa-surface)] border border-[var(--vexa-border)] p-3.5 space-y-1.5">
              <p className="font-semibold text-[#EFD69F]">Prepared X Post</p>
              <p className="text-[11px] leading-relaxed vexa-text-muted">
                I just voted for {artist.name} ({COUNTRY_FLAGS[artist.country]} {artist.country}) at the VEXA 2026 Awards! Send your Hearts &amp; hang a locked letter on their 3D Wishing Tree before Dec 31! #VEXAAwards #{artist.name.replace(/\s+/g, '')}
              </p>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <a
                href={xIntentUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => performDailyShare()}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#D9B978] text-[#17121F] font-semibold hover:bg-[#EFD69F]"
              >
                <Share2 className="h-4 w-4" aria-hidden="true" />
                <span>Post on X to Vote (+Daily Streak)</span>
              </a>
              <button
                type="button"
                disabled={!posterReady}
                onClick={handleDownloadPoster}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#B98AE8]/55 text-[#DFC4FA] font-semibold hover:bg-[#B98AE8] hover:text-[#17121F] cursor-pointer disabled:opacity-50"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Download Voting Poster (PNG)</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopyMessage()}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[var(--vexa-border)] font-semibold hover:border-[#D9B978] cursor-pointer"
              >
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>Copy Message &amp; Voting Link</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
