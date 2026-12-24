import React, { useMemo, useState } from 'react';
import { Mail, Send, Save, Eye, ShieldCheck, Lock, Globe } from 'lucide-react';
import { useVexa } from '../context/VexaContext';
import { VEXA_MEDIA } from '../data/platformData';
import type { LetterPrivacy, LetterTheme, StarLetter } from '../types/vexa';

import { useChristmas } from '../context/ChristmasContext';

const THEME_CLASS: Record<LetterTheme, string> = {
  cream: 'vexa-parchment-cream',
  orchid: 'vexa-parchment-orchid',
  rose: 'vexa-parchment-rose',
  obsidian: 'vexa-parchment-obsidian',
  christmas: 'vexa-parchment-christmas',
  velvet: 'vexa-parchment-velvet',
};

export const LettersPage: React.FC = () => {
  const { artists, letters, saveLetter, user } = useVexa();
  const { christmasEnabled } = useChristmas();

  const [view, setView] = useState<'gallery' | 'compose' | 'mine'>('gallery');
  const [filterArtist, setFilterArtist] = useState<string>('all');

  // Composer state
  const [artistId, setArtistId] = useState('couple-3');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [theme, setTheme] = useState<LetterTheme>('cream');
  const [signature, setSignature] = useState(user?.displayName || '');
  const [privacy, setPrivacy] = useState<LetterPrivacy>('named');
  const [envelopeOpen, setEnvelopeOpen] = useState(false);

  // Lightbox reader
  const [reading, setReading] = useState<StarLetter | null>(null);
  const [readerOpen, setReaderOpen] = useState(false);

  const selectedArtist = artists.find((a) => a.id === artistId) || artists[0];

  const publicLetters = useMemo(() => {
    return letters.filter((l) => {
      if (l.status !== 'Approved' && l.status !== 'Delivered') return false;
      if (l.privacy === 'private') return false;
      if (filterArtist !== 'all' && l.artistId !== filterArtist) return false;
      return true;
    });
  }, [letters, filterArtist]);

  const myLetters = useMemo(() => letters.filter((l) => l.isOwn), [letters]);

  const handleSubmit = (status: 'Draft' | 'Submitted') => {
    if (!title.trim() || !body.trim()) return;
    saveLetter({
      artistId: selectedArtist.id,
      artistName: selectedArtist.name,
      title,
      body,
      theme,
      signature: signature || user?.displayName || 'A Grateful Fan',
      privacy,
      status,
    });
    setTitle('');
    setBody('');
    setEnvelopeOpen(false);
    setView('mine');
  };

  return (
    <div className="space-y-8 vexa-page-enter">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#D9B978]/35 min-h-[240px] flex items-end">
        <img
          src={VEXA_MEDIA.lettersDesk}
          alt="Handmade parchment letter with gold wax seal"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#17121F]/95 via-[#17121F]/70 to-[#17121F]/35"
        />
        <div className="relative z-10 p-7 sm:p-9 max-w-2xl">
          <p className="text-xs font-medium tracking-[0.14em] text-[#EFD69F] uppercase">
            {christmasEnabled ? 'Letters Under the Tree · Festive Edition' : 'Letters to the Stars'}
          </p>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl font-semibold text-[#F1EAF3] leading-tight">
            Some feelings deserve more than a vote.
          </h1>
          <p className="mt-2.5 text-sm text-[#E4D8EC]">
            Write a heartfelt keepsake letter addressed to your favourite solo artist, music group, or on-screen couple.
            {christmasEnabled ? ' Festive evergreen and velvet red stationery are unlocked for the Winter Premiere.' : ''}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setView('compose')}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#D9B978] px-4 text-xs font-semibold text-[#17121F] hover:bg-[#EFD69F] cursor-pointer"
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Write a Letter</span>
            </button>
            <button
              type="button"
              onClick={() => setView('gallery')}
              className="inline-flex h-10 items-center rounded-lg border border-[#F1EAF3]/35 bg-[#17121F]/65 px-4 text-xs font-medium text-[#F1EAF3] backdrop-blur-md cursor-pointer"
            >
              Public Gallery ({publicLetters.length})
            </button>
            <button
              type="button"
              onClick={() => setView('mine')}
              className="inline-flex h-10 items-center rounded-lg border border-[#F1EAF3]/35 bg-[#17121F]/65 px-4 text-xs font-medium text-[#F1EAF3] backdrop-blur-md cursor-pointer"
            >
              My Letters ({myLetters.length})
            </button>
          </div>
        </div>
      </section>

      {/* Transparency Banner */}
      <div className="vexa-panel rounded-xl px-4 py-3 flex items-start gap-2.5 text-xs vexa-text-muted">
        <ShieldCheck className="h-4 w-4 text-[#D9B978] shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          All submitted letters undergo moderation to prevent harassment, personal info exposure, and spam. VEXA never claims a celebrity has read or automatically received a letter unless delivery is independently confirmed.
        </span>
      </div>

      {/* Compose View */}
      {view === 'compose' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 vexa-panel rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-3xl font-semibold">Compose Your Letter</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium vexa-text-muted mb-1">
                  Recipient
                </label>
                <select
                  value={artistId}
                  onChange={(e) => setArtistId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-sm"
                >
                  {artists.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.country})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium vexa-text-muted mb-1">
                  Stationery theme
                </label>
                <select
                  value={theme}
                  onChange={(e) => setTheme(e.target.value as LetterTheme)}
                  className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-sm"
                >
                  <option value="cream">Cream Cotton Parchment</option>
                  <option value="orchid">Royal Orchid Paper</option>
                  <option value="rose">Rose Quartz Silk</option>
                  <option value="obsidian">Obsidian &amp; Champagne Gold</option>
                  <option value="christmas">Winter Evergreen &amp; Gold (Festive)</option>
                  <option value="velvet">Velvet Red Keepsake (Festive)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium vexa-text-muted mb-1">
                Letter title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Thank you for every quiet comfort this year"
                className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium vexa-text-muted mb-1">
                Your message
              </label>
              <textarea
                rows={7}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder={`Dear ${selectedArtist.name},\n\nWrite something respectful, warm, and memorable…`}
                className="w-full rounded-xl border border-[var(--vexa-border)] bg-[var(--vexa-surface)] p-4 text-sm leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium vexa-text-muted mb-1">
                  Closing signature
                </label>
                <input
                  type="text"
                  value={signature}
                  onChange={(e) => setSignature(e.target.value)}
                  placeholder="With warmth, Your Name"
                  className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium vexa-text-muted mb-1">
                  Display privacy (if approved)
                </label>
                <select
                  value={privacy}
                  onChange={(e) => setPrivacy(e.target.value as LetterPrivacy)}
                  className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-sm"
                >
                  <option value="named">Public under my display name</option>
                  <option value="anonymous">Public anonymously</option>
                  <option value="private">Private (only visible to me &amp; moderators)</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => handleSubmit('Submitted')}
                disabled={!title.trim() || !body.trim()}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#D9B978] px-5 text-xs font-semibold text-[#17121F] hover:bg-[#EFD69F] disabled:opacity-45 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Seal &amp; Submit for Review</span>
              </button>
              <button
                type="button"
                onClick={() => handleSubmit('Draft')}
                disabled={!title.trim() || !body.trim()}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-[var(--vexa-border)] px-4 text-xs font-medium hover:border-[#D9B978]/50 disabled:opacity-45 cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Save Draft</span>
              </button>
              <button
                type="button"
                onClick={() => setEnvelopeOpen((o) => !o)}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#B98AE8]/45 px-4 text-xs font-medium text-[#B98AE8] cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{envelopeOpen ? 'Seal Envelope' : 'Preview Envelope'}</span>
              </button>
            </div>
          </div>

          {/* 3D Live Stationery & Envelope Preview */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div
              className={`vexa-stage-3d relative rounded-2xl border border-[#D9B978]/45 p-6 shadow-2xl min-h-[380px] flex flex-col justify-between transition-all ${THEME_CLASS[theme]} ${
                envelopeOpen ? 'vexa-envelope-open' : ''
              }`}
            >
              {/* Gold Wax Seal */}
              <div className="flex items-center justify-between text-xs opacity-75">
                <span className="font-display italic text-base">To {selectedArtist.name}</span>
                <span className="h-9 w-9 rounded-full bg-gradient-to-br from-[#EFD69F] via-[#D9B978] to-[#9E7830] shadow-md flex items-center justify-center font-display font-bold text-[#17121F] text-sm border border-white/40">
                  V
                </span>
              </div>

              <div className="my-5">
                <h3 className="font-display text-3xl font-semibold leading-tight">
                  {title || 'Your Letter Title'}
                </h3>
                <p className="mt-4 font-display text-lg leading-relaxed whitespace-pre-wrap opacity-90">
                  {body ||
                    'Write your heartfelt note on the left to watch it come alive on archival stationery with a champagne gold wax seal.'}
                </p>
              </div>

              <div className="pt-4 border-t border-current/15 flex items-center justify-between text-xs opacity-80">
                <span className="font-display italic text-base">
                  {privacy === 'anonymous'
                    ? 'Anonymous Fan'
                    : signature || 'With warmth'}
                </span>
                <span className="inline-flex items-center gap-1">
                  {privacy === 'private' ? <Lock className="h-3 w-3" /> : <Globe className="h-3 w-3" />}
                  <span className="capitalize">{privacy}</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Public Gallery */}
      {view === 'gallery' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-3xl font-semibold">Approved Public Letters</h2>
            <select
              value={filterArtist}
              onChange={(e) => setFilterArtist(e.target.value)}
              className="h-9 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-xs"
            >
              <option value="all">All artists &amp; couples</option>
              {Array.from(new Set(letters.map((l) => l.artistId))).map((id) => {
                const match = letters.find((l) => l.artistId === id);
                return (
                  <option key={id} value={id}>
                    {match?.artistName || id}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {publicLetters.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => {
                  setReading(l);
                  setReaderOpen(false);
                  window.setTimeout(() => setReaderOpen(true), 120);
                }}
                className={`text-left rounded-2xl border border-[#D9B978]/40 p-6 shadow-xl hover:-translate-y-1 transition-transform cursor-pointer flex flex-col justify-between min-h-[250px] ${THEME_CLASS[l.theme]}`}
              >
                <div>
                  <div className="flex items-center justify-between text-xs opacity-75">
                    <span className="font-semibold">To {l.artistName}</span>
                    <span>{l.status}</span>
                  </div>
                  <h3 className="mt-3 font-display text-2xl font-semibold leading-snug">
                    {l.title}
                  </h3>
                  <p className="mt-2 font-display text-base leading-relaxed line-clamp-4 opacity-90">
                    {l.body}
                  </p>
                </div>
                <div className="mt-5 pt-3 border-t border-current/15 flex items-center justify-between text-xs opacity-80">
                  <span className="italic">{l.privacy === 'anonymous' ? 'Anonymous Fan' : l.signature}</span>
                  <span>{l.createdAt}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Personal Outbox */}
      {view === 'mine' && (
        <div className="space-y-4">
          <h2 className="font-display text-3xl font-semibold">My Letters &amp; Status</h2>
          {myLetters.length === 0 ? (
            <div className="vexa-panel rounded-2xl py-14 text-center">
              <p className="font-display text-2xl">You haven’t written a letter yet</p>
              <button
                type="button"
                onClick={() => setView('compose')}
                className="mt-4 h-10 rounded-lg bg-[#D9B978] px-5 text-xs font-semibold text-[#17121F] cursor-pointer"
              >
                Write your first letter
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myLetters.map((l) => (
                <article key={l.id} className="vexa-panel rounded-2xl p-5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#D9B978] font-medium">To {l.artistName}</span>
                    <span className="text-[#B98AE8] font-semibold">{l.status}</span>
                  </div>
                  <h3 className="font-display text-2xl font-semibold">{l.title}</h3>
                  <p className="text-xs vexa-text-muted line-clamp-3">{l.body}</p>
                  {l.moderationNote && (
                    <p className="text-[11px] text-[#E88DAF]">Moderator note: {l.moderationNote}</p>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Reading Lightbox */}
      {reading && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0D0914]/82 backdrop-blur-md"
          onClick={() => setReading(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-xl rounded-2xl border border-[#D9B978]/55 p-8 sm:p-10 shadow-2xl transition-all duration-300 ${THEME_CLASS[reading.theme]} ${
              readerOpen ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
            }`}
          >
            <div className="flex items-center justify-between text-xs opacity-75">
              <span className="font-display italic text-lg">To {reading.artistName}</span>
              <span className="h-9 w-9 rounded-full bg-gradient-to-br from-[#EFD69F] via-[#D9B978] to-[#9E7830] flex items-center justify-center font-display font-bold text-[#17121F]">
                V
              </span>
            </div>
            <h2 className="mt-4 font-display text-4xl font-semibold leading-tight">
              {reading.title}
            </h2>
            <p className="mt-5 font-display text-xl leading-relaxed whitespace-pre-wrap">
              {reading.body}
            </p>
            <div className="mt-8 pt-4 border-t border-current/20 flex items-center justify-between text-xs opacity-80">
              <span className="font-display italic text-lg">
                {reading.privacy === 'anonymous' ? 'Anonymous Fan' : reading.signature}
              </span>
              <button
                type="button"
                onClick={() => setReading(null)}
                className="font-sans font-semibold underline cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
