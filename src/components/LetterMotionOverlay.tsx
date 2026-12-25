import React, { useEffect, useRef, useState } from 'react';
import { Download, Film, Sparkles, X } from 'lucide-react';

export type LetterMotionMode = 'entering' | 'closing';

export const LETTER_MEDIA_ASSETS = {
  entering: '/assets/aistudio/image_70d3057e.png',
  closing: '/assets/aistudio/image_630e31ee.png',
  vexaLogo: '/assets/aistudio/image_ac23c6f2.png',
} as const;

interface LetterMotionOverlayProps {
  mode: LetterMotionMode;
  artistName?: string;
  onClose: () => void;
  autoCloseMs?: number;
}

interface Particle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
  color: string;
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function createParticles(mode: LetterMotionMode, count: number, w: number, h: number): Particle[] {
  const palette =
    mode === 'entering'
      ? ['#FFD599', '#F5A65B', '#FFE8C2', '#D9B978']
      : ['#EFD69F', '#93C5FD', '#FFFFFF', '#E9D5FF', '#FDE047'];

  return Array.from({ length: count }, (_, i) => ({
    x: ((i * 73.1) % w),
    y: ((i * 41.7) % h),
    r: 1.2 + (i % 4) * 0.9,
    vx: mode === 'entering' ? Math.sin(i) * 14 : 24 + (i % 5) * 12,
    vy: mode === 'entering' ? -(16 + (i % 4) * 10) : -8 + Math.cos(i) * 14,
    alpha: 0.35 + (i % 5) * 0.13,
    phase: i * 0.7,
    color: palette[i % palette.length],
  }));
}

function drawFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  bg: HTMLImageElement | null,
  logo: HTMLImageElement | null,
  particles: Particle[],
  progress: number,
  mode: LetterMotionMode,
  artistName?: string
) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#0D0916';
  ctx.fillRect(0, 0, w, h);

  // Smooth Ken Burns zoom & gentle pan
  const ease = 0.5 - 0.5 * Math.cos(Math.min(1, progress) * Math.PI);
  const scale = mode === 'entering' ? 1.0 + ease * 0.08 : 1.08 - ease * 0.08;
  const panX = mode === 'entering' ? -ease * 18 : -16 + ease * 32;
  const panY = mode === 'entering' ? -ease * 10 : ease * 8;

  if (bg) {
    const imgRatio = bg.width / Math.max(1, bg.height);
    const canvasRatio = w / h;
    let dw = w;
    let dh = h;
    if (imgRatio > canvasRatio) {
      dw = h * imgRatio;
    } else {
      dh = w / imgRatio;
    }
    ctx.save();
    ctx.translate(w / 2 + panX, h / 2 + panY);
    ctx.scale(scale, scale);
    ctx.drawImage(bg, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
  }

  // Subtle atmospheric vignette for luxury depth & crisp text readability
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, 'rgba(13, 9, 22, 0.45)');
  grad.addColorStop(0.55, 'rgba(13, 9, 22, 0.12)');
  grad.addColorStop(1, 'rgba(13, 9, 22, 0.82)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Floating candle embers / stardust particles
  for (const p of particles) {
    const px = ((p.x + p.vx * progress * 5) % w + w) % w;
    const py = ((p.y + p.vy * progress * 5) % h + h) % h;
    const twinkle = 0.55 + 0.45 * Math.sin(progress * Math.PI * 6 + p.phase);
    ctx.save();
    ctx.globalAlpha = p.alpha * twinkle;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(px, py, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Soft golden corner logo badge (VEXA 100 Awards)
  if (logo) {
    const badgeSize = Math.round(h * 0.13);
    const bx = w - badgeSize - 28;
    const by = 24;
    ctx.save();
    ctx.beginPath();
    ctx.arc(bx + badgeSize / 2, by + badgeSize / 2, badgeSize / 2 + 2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(13, 9, 22, 0.85)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(217, 185, 120, 0.85)';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(bx + badgeSize / 2, by + badgeSize / 2, badgeSize / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(logo, bx, by, badgeSize, badgeSize);
    ctx.restore();
  }

  // Caption fades in gracefully (never exposes secret letter body text!)
  const textAlpha = Math.min(1, Math.max(0, (progress - 0.08) / 0.25));
  ctx.save();
  ctx.globalAlpha = textAlpha;
  ctx.textAlign = 'center';

  const eyebrow =
    mode === 'entering'
      ? 'VEXA 100 AWARDS · OPENING PARCHMENT'
      : 'VEXA 100 AWARDS · SEALED WITH LOVE';
  const headline =
    mode === 'entering'
      ? artistName
        ? `Writing to ${artistName}`
        : 'Unsent Words Begin Here'
      : artistName
        ? `Sealed for ${artistName}`
        : 'Your Letter Has Taken Flight';
  const subline =
    mode === 'entering'
      ? 'Every word stays private and sealed until Reveal Day.'
      : 'Locked safely under the tree · Unlocks Dec 31st, 2026.';

  ctx.font = `600 ${Math.round(h * 0.024)}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillStyle = '#EFD69F';
  ctx.fillText(eyebrow, w / 2, h - 98);

  ctx.font = `600 ${Math.round(h * 0.064)}px "Cormorant Garamond", Georgia, serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(headline, w / 2, h - 54);

  ctx.font = `500 ${Math.round(h * 0.026)}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillStyle = 'rgba(241, 234, 243, 0.88)';
  ctx.fillText(subline, w / 2, h - 24);
  ctx.restore();

  // Gentle fade-in / fade-out envelope for smooth entering & closing transitions
  const fadeIn = Math.min(1, progress / 0.14);
  const fadeOut = progress > 0.88 ? Math.max(0, (1 - progress) / 0.12) : 1;
  const master = Math.min(fadeIn, fadeOut);
  if (master < 1) {
    ctx.fillStyle = `rgba(13, 9, 22, ${1 - master})`;
    ctx.fillRect(0, 0, w, h);
  }
}

export const LetterMotionOverlay: React.FC<LetterMotionOverlayProps> = ({
  mode,
  artistName,
  onClose,
  autoCloseMs = 3800,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [exporting, setExporting] = useState(false);
  const [exportNote, setExportNote] = useState<string | null>(null);
  const pausedForExportRef = useRef(false);

  useEffect(() => {
    let rafId = 0;
    let alive = true;
    const w = 960;
    const h = 540;
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const particles = createParticles(mode, mode === 'entering' ? 28 : 48, w, h);
    let bgImg: HTMLImageElement | null = null;
    let logoImg: HTMLImageElement | null = null;
    const start = performance.now();
    const duration = Math.max(2600, autoCloseMs);

    void Promise.all([
      loadImg(LETTER_MEDIA_ASSETS[mode]),
      loadImg(LETTER_MEDIA_ASSETS.vexaLogo),
    ]).then(([bg, logo]) => {
      if (!alive) return;
      bgImg = bg;
      logoImg = logo;
    });

    const loop = (now: number) => {
      if (!alive) return;
      const elapsed = now - start;
      const rawProgress = (elapsed % duration) / duration;
      if (!pausedForExportRef.current) {
        drawFrame(ctx, w, h, bgImg, logoImg, particles, rawProgress, mode, artistName);
      }
      if (!pausedForExportRef.current && autoCloseMs > 0 && elapsed >= duration) {
        onClose();
        return;
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
    };
  }, [artistName, autoCloseMs, mode, onClose]);

  const handleDownloadVideo = async () => {
    if (exporting) return;
    setExporting(true);
    pausedForExportRef.current = true;
    setExportNote('Rendering animated keepsake video…');

    try {
      const w = 960;
      const h = 540;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx || typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
        throw new Error('Video recording is not supported in this browser.');
      }

      const [bgImg, logoImg] = await Promise.all([
        loadImg(LETTER_MEDIA_ASSETS[mode]),
        loadImg(LETTER_MEDIA_ASSETS.vexaLogo),
      ]);
      const particles = createParticles(mode, mode === 'entering' ? 28 : 48, w, h);

      const stream = canvas.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : MediaRecorder.isTypeSupported('video/webm')
          ? 'video/webm'
          : '';
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const done = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType || 'video/webm' }));
      });

      recorder.start();
      const totalMs = 4200;
      const start = performance.now();
      await new Promise<void>((resolve) => {
        const step = (now: number) => {
          const p = Math.min(1, (now - start) / totalMs);
          drawFrame(ctx, w, h, bgImg, logoImg, particles, p, mode, artistName);
          if (p < 1) {
            requestAnimationFrame(step);
          } else {
            resolve();
          }
        };
        requestAnimationFrame(step);
      });

      recorder.stop();
      const blob = await done;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const safeSlug = (artistName || 'vexa-letter').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      a.download = `vexa-100-${mode}-${safeSlug}.webm`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      setExportNote('Saved animated keepsake video!');
    } catch {
      setExportNote('Could not record video in this browser — try Chrome or Edge.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'entering' ? 'Opening letter cinematic' : 'Letter sealed cinematic'}
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#090611]/92 p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl overflow-hidden rounded-2xl border border-[#D9B978]/55 bg-[#120C1E] shadow-2xl"
      >
        <div className="relative aspect-video w-full bg-[#0D0916]">
          <canvas ref={canvasRef} className="h-full w-full object-cover" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close letter cinematic"
            className="absolute top-3 right-3 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#D9B978]/50 bg-[#120C1E]/80 text-[#EFD69F] hover:bg-[#D9B978] hover:text-[#17121F] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D9B978]/30 px-5 py-3.5">
          <div className="flex items-center gap-2 text-xs text-[#EFD69F]">
            <Film className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {exportNote ||
                (mode === 'entering'
                  ? 'Candlelit opening animation · Turn this moment into a video clip'
                  : 'Starlight sealing animation · Save as a keepsake video clip')}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={exporting}
              onClick={() => void handleDownloadVideo()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#D9B978] px-3.5 text-xs font-semibold text-[#17121F] hover:bg-[#EFD69F] disabled:opacity-50 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{exporting ? 'Creating Video…' : 'Save Video (.webm)'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-[var(--vexa-border)] px-3 text-xs font-medium text-[#F1EAF3] hover:border-[#D9B978] cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{mode === 'entering' ? 'Start Writing' : 'Continue'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
