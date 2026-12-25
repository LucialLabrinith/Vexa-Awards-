import React, { useEffect, useMemo, useState } from 'react';
import {
  Clock,
  Edit3,
  Eye,
  Film,
  Flag,
  Globe,
  Lock,
  Mail,
  RotateCcw,
  Save,
  Search,
  Send,
  ShieldCheck,
  Trees,
  Trophy,
  X,
} from 'lucide-react';
import { useVexa } from '../context/VexaContext';
import { LETTER_MEDIA_ASSETS, LetterMotionOverlay, type LetterMotionMode } from './LetterMotionOverlay';
import { VexaMascotAvatar } from './VexaMascots';
import {
  ENVELOPE_CATALOG,
  STATIONERY_CATALOG,
  WAX_SEAL_CATALOG,
  type LetterPrivacy,
  type LetterTheme,
  type StarLetter,
} from '../types/vexa';

const THEME_CLASS: Record<LetterTheme, string> = {
  cream: 'vexa-parchment-cream',
  orchid: 'vexa-parchment-orchid',
  rose: 'vexa-parchment-rose',
  obsidian: 'vexa-parchment-obsidian',
  christmas: 'vexa-parchment-christmas',
  velvet: 'vexa-parchment-velvet',
};

function formatCountdown(targetIso: string): string {
  const diff = Math.max(0, Date.parse(targetIso) - Date.now());
  if (diff <= 0) return 'Reveal Day is LIVE';
  const d = Math.floor(diff / (1000 * 60 * 60 * 24));
  const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const m = Math.floor((diff / (1000 * 60)) % 60);
  return `${d}d ${h}h ${m}m until unlock`;
}

export const LettersPage: React.FC = () => {
  const {
    artists,
    letters,
    saveLetter,
    withdrawLetter,
    reportLetter,
    user,
    letterRevealDate,
    isLettersRevealed,
    letterBonusAwardedArtistId,
    awardMostLettersWinner,
    composePresetArtistId,
    clearComposePresetArtistId,
    serverOwnedItemIds,
    openCheckout,
    openTreeForArtist,
  } = useVexa();

  const [view, setView] = useState<'gallery' | 'compose' | 'mine'>('gallery');
  const [motionState, setMotionState] = useState<{ mode: LetterMotionMode; artistName?: string; autoCloseMs?: number } | null>(null);

  // Gallery filters
  const [searchQuery, setSearchQuery] = useState('');
  const [recipientType, setRecipientType] = useState<'all' | 'solo' | 'group' | 'couple'>('all');
  const [filterArtist, setFilterArtist] = useState<string>('all');
  const [filterCountry, setFilterCountry] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<'latest' | 'oldest'>('latest');

  // Countdown tick
  const [revealCountdown, setRevealCountdown] = useState(() => formatCountdown(letterRevealDate));
  useEffect(() => {
    setRevealCountdown(formatCountdown(letterRevealDate));
    const timer = window.setInterval(() => setRevealCountdown(formatCountdown(letterRevealDate)), 30000);
    return () => window.clearInterval(timer);
  }, [letterRevealDate]);

  // Composer state
  const [editingDraftId, setEditingDraftId] = useState<string | undefined>(undefined);
  const [recipientLockedFromTree, setRecipientLockedFromTree] = useState(false);
  const [withdrawnFromId, setWithdrawnFromId] = useState<string | undefined>(undefined);
  const [artistId, setArtistId] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [stationeryId, setStationeryId] = useState('stat-cream');
  const [envelopeId, setEnvelopeId] = useState('env-evergreen');
  const [waxSealId, setWaxSealId] = useState('seal-star');
  const [signature, setSignature] = useState(user?.displayName || '');
  const [city, setCity] = useState('');
  const [countryLabel, setCountryLabel] = useState('');
  const [showName, setShowName] = useState(true);
  const [showLocation, setShowLocation] = useState(false);
  const [privacy, setPrivacy] = useState<LetterPrivacy>('named');
  const [composeError, setComposeError] = useState<string | null>(null);

  // Reader modal
  const [reading, setReading] = useState<StarLetter | null>(null);
  const [reportMode, setReportMode] = useState(false);
  const [reportReason, setReportReason] = useState('');

  // When launched from an artist tree's "Write a Letter" button, pre-lock recipient
  useEffect(() => {
    if (composePresetArtistId) {
      setArtistId(composePresetArtistId);
      setRecipientLockedFromTree(true);
      setEditingDraftId(undefined);
      setWithdrawnFromId(undefined);
      setComposeError(null);
      setView('compose');
      const target = artists.find((a) => a.id === composePresetArtistId);
      setMotionState({ mode: 'entering', artistName: target?.name, autoCloseMs: 3600 });
      clearComposePresetArtistId();
    }
  }, [artists, clearComposePresetArtistId, composePresetArtistId]);

  const selectedArtist = artistId ? artists.find((a) => a.id === artistId) || null : null;
  const activeStationery = STATIONERY_CATALOG.find((s) => s.id === stationeryId) || STATIONERY_CATALOG[0];
  const activeEnvelope = ENVELOPE_CATALOG.find((e) => e.id === envelopeId) || ENVELOPE_CATALOG[0];
  const activeSeal = WAX_SEAL_CATALOG.find((s) => s.id === waxSealId) || WAX_SEAL_CATALOG[0];

  const letterLeaders = useMemo(() => {
    const counts = new Map<string, number>();
    for (const l of letters) {
      if (l.status === 'Draft' || l.status === 'Removed' || l.status === 'Rejected') continue;
      counts.set(l.artistId, (counts.get(l.artistId) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([id, count]) => ({ artist: artists.find((a) => a.id === id), count }))
      .filter((row): row is { artist: (typeof artists)[number]; count: number } => Boolean(row.artist))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [artists, letters]);

  const artistMap = useMemo(() => {
    const map = new Map<string, (typeof artists)[number]>();
    for (const a of artists) map.set(a.id, a);
    return map;
  }, [artists]);

  // Only expose countries from approved, named public letters whose author explicitly enabled showLocation
  const consentingCountries = useMemo(() => {
    const set = new Set<string>();
    for (const l of letters) {
      if (
        (l.status === 'Approved' || l.status === 'Delivered') &&
        l.privacy === 'named' &&
        l.showLocation &&
        l.countryLabel?.trim()
      ) {
        set.add(l.countryLabel.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [letters]);

  // Strictly exclude private & non-approved letters from Letters Under the Tree public collection
  const publicLetters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = letters.filter((l) => {
      if (l.status !== 'Approved' && l.status !== 'Delivered') return false;
      if (l.privacy === 'private') return false;
      if (filterArtist !== 'all' && l.artistId !== filterArtist) return false;

      const rec = artistMap.get(l.artistId);
      if (recipientType === 'couple' && !rec?.is_couple) return false;
      if (recipientType === 'group' && !rec?.is_group) return false;
      if (recipientType === 'solo' && (rec?.is_couple || rec?.is_group)) return false;

      if (filterCountry !== 'all') {
        if (l.privacy !== 'named' || !l.showLocation || l.countryLabel?.trim() !== filterCountry) {
          return false;
        }
      }

      if (q) {
        const hay = `${l.artistName} ${l.privacy === 'named' ? l.authorName : ''} ${isLettersRevealed ? `${l.title} ${l.body}` : ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return sortOrder === 'oldest' ? [...list].reverse() : list;
  }, [artistMap, filterArtist, filterCountry, isLettersRevealed, letters, recipientType, searchQuery, sortOrder]);

  const myLetters = useMemo(() => letters.filter((l) => l.isOwn), [letters]);

  const resetComposer = () => {
    setEditingDraftId(undefined);
    setRecipientLockedFromTree(false);
    setWithdrawnFromId(undefined);
    setArtistId('');
    setTitle('');
    setBody('');
    setComposeError(null);
  };

  const handleLoadDraft = (draft: StarLetter) => {
    setEditingDraftId(draft.id);
    setArtistId(draft.artistId);
    setRecipientLockedFromTree(false);
    setWithdrawnFromId(undefined);
    setTitle(draft.title);
    setBody(draft.body);
    setStationeryId(draft.stationeryId || 'stat-cream');
    setEnvelopeId(draft.envelopeId || 'env-evergreen');
    setWaxSealId(draft.waxSealId || 'seal-star');
    setSignature(draft.signature || user?.displayName || '');
    setCity(draft.city || '');
    setCountryLabel(draft.countryLabel || '');
    setShowName(draft.showName ?? draft.privacy !== 'anonymous');
    setShowLocation(Boolean(draft.showLocation));
    setPrivacy(draft.privacy);
    setComposeError(null);
    setView('compose');
  };

  const handleReplaceWithdrawn = (oldLetter: StarLetter) => {
    setEditingDraftId(undefined);
    setArtistId(oldLetter.artistId);
    setRecipientLockedFromTree(true);
    setWithdrawnFromId(oldLetter.id);
    setTitle(oldLetter.title);
    setBody(oldLetter.body);
    setStationeryId(oldLetter.stationeryId || 'stat-cream');
    setEnvelopeId(oldLetter.envelopeId || 'env-evergreen');
    setWaxSealId(oldLetter.waxSealId || 'seal-star');
    setPrivacy(oldLetter.privacy);
    setComposeError(null);
    setView('compose');
  };

  const handleSubmit = (status: 'Draft' | 'Pending moderation') => {
    if (!selectedArtist) {
      setComposeError('Please choose a recipient from the nominees dropdown first.');
      return;
    }
    if (activeStationery.isPremium && activeStationery.productId && !serverOwnedItemIds.includes(activeStationery.productId)) {
      setComposeError('Please switch to a free stationery or complete checkout for Gilded Winter Foil.');
      return;
    }
    const res = saveLetter({
      id: editingDraftId,
      artistId: selectedArtist.id,
      artistName: selectedArtist.name,
      title,
      body,
      theme: activeStationery.theme,
      signature: signature || user?.displayName || 'A Grateful Fan',
      privacy,
      status,
      stationeryId,
      envelopeId,
      waxSealId,
      city: showLocation ? city : '',
      countryLabel: showLocation ? countryLabel : '',
      showName: privacy === 'anonymous' ? false : showName,
      showLocation: privacy === 'anonymous' ? false : showLocation,
      withdrawnFromId,
    });
    if (!res.ok) {
      setComposeError(res.error || 'Could not save letter.');
      return;
    }
    const recipientName = selectedArtist.name;
    resetComposer();
    setView('mine');
    if (status !== 'Draft') {
      setMotionState({ mode: 'closing', artistName: recipientName, autoCloseMs: 4200 });
    }
  };

  return (
    <div className="space-y-8 vexa-page-enter">
      {motionState && (
        <LetterMotionOverlay
          mode={motionState.mode}
          artistName={motionState.artistName}
          autoCloseMs={motionState.autoCloseMs}
          onClose={() => setMotionState(null)}
        />
      )}
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#D9B978]/35 min-h-[260px] flex items-end">
        <img
          src={LETTER_MEDIA_ASSETS.closing}
          alt="Sparkling wax-sealed letters flying through midnight stardust"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#17121F]/94 via-[#17121F]/76 to-[#17121F]/35"
        />
        <div className="relative z-10 p-7 sm:p-9 max-w-2xl space-y-2.5">
          <div className="flex items-center gap-3">
            <VexaMascotAvatar id="orchid" size="sm" />
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D9B978]">
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Letters to the Stars · Sealed Until Dec 31st</span>
            </p>
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#F1EAF3] leading-tight">
            Letters Under the Tree
          </h1>
          <p className="text-xs sm:text-sm text-[#DFD5E6] leading-relaxed">
            Basic letters are always 100% free. Experience candlelit entering and starlight closing animations—and save either letter scene as a downloadable keepsake video!
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <div className="inline-flex items-center gap-2 rounded-lg border border-[#D9B978]/45 bg-[#17121F]/80 px-3 py-1.5 text-xs text-[#EFD69F]">
              {isLettersRevealed ? <Eye className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
              <span>
                Reveal Day: <strong>{new Date(letterRevealDate).toLocaleDateString()}</strong> · {revealCountdown}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMotionState({ mode: 'entering', autoCloseMs: 0 })}
              className="vexa-press inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#D9B978]/50 bg-[#17121F]/80 px-3 text-[11px] font-semibold text-[#EFD69F] hover:bg-[#D9B978] hover:text-[#17121F] cursor-pointer"
            >
              <Film className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Opening Video</span>
            </button>
            <button
              type="button"
              onClick={() => setMotionState({ mode: 'closing', autoCloseMs: 0 })}
              className="vexa-press inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#B98AE8]/55 bg-[#17121F]/80 px-3 text-[11px] font-semibold text-[#DFC4FA] hover:bg-[#B98AE8] hover:text-[#17121F] cursor-pointer"
            >
              <Film className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Closing Video</span>
            </button>
          </div>
        </div>
      </section>

      {/* +5,000 Bonus Votes Most Letters Award Banner */}
      <section className="vexa-panel-gold rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#EFD69F]">
              <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reveal Day Award · January 2, 2027</span>
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold">
              Most Sealed Letters Wins +5,000 Bonus Votes
            </h2>
            <p className="text-xs vexa-text-muted max-w-[60ch]">
              Every sealed letter placed inside an artist&apos;s tree stays locked until{' '}
              <strong>{new Date(letterRevealDate).toLocaleDateString()}</strong> so no one can read it early. The nominee with the most letters wins <strong>+5,000 promo votes</strong>.
            </p>
          </div>
          {user?.role === 'admin' && (
            <button
              type="button"
              disabled={Boolean(letterBonusAwardedArtistId)}
              onClick={awardMostLettersWinner}
              className="h-9 rounded-lg border border-[#D9B978]/60 px-3.5 text-xs font-semibold text-[#EFD69F] hover:bg-[#D9B978] hover:text-[#17121F] disabled:opacity-45 cursor-pointer shrink-0"
            >
              {letterBonusAwardedArtistId ? '+5,000 Bonus Awarded' : 'Admin: Award +5,000 Votes'}
            </button>
          )}
        </div>
        {letterLeaders.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {letterLeaders.map((row, idx) => (
              <button
                key={row.artist.id}
                type="button"
                onClick={() => openTreeForArtist(row.artist.id)}
                className="rounded-xl border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:border-[#D9B978]/55 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono text-xs font-semibold text-[#D9B978] w-5 tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="text-xs font-semibold truncate">{row.artist.name}</span>
                </div>
                <span className="font-mono text-xs font-semibold text-[#EFD69F] tabular-nums shrink-0">
                  {row.count} {row.count === 1 ? 'letter' : 'letters'}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Honest disclaimer */}
      <div className="vexa-panel rounded-xl p-4 flex items-start gap-2.5 text-xs vexa-text-muted">
        <ShieldCheck className="h-4 w-4 text-[#D9B978] shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          Letters remain strictly sealed until Reveal Day so nobody can read them early. Private letters stay hidden from trees, search, and this public gallery; optional foil stationery never grants delivery priority.
        </span>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'gallery', label: `Letters Under the Tree (${publicLetters.length})` },
            { id: 'compose', label: 'Write a Letter' },
            { id: 'mine', label: `My Letters (${myLetters.length})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setView(t.id);
              if (t.id === 'compose') {
                setMotionState({ mode: 'entering', artistName: selectedArtist?.name, autoCloseMs: 3600 });
              }
            }}
            className={`vexa-press h-10 rounded-xl px-4 text-xs font-semibold cursor-pointer ${
              view === t.id ? 'bg-[#D9B978] text-[#17121F]' : 'vexa-panel hover:border-[#D9B978]/50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* CENTRAL PUBLIC GALLERY: LETTERS UNDER THE TREE */}
      {view === 'gallery' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
            <label className="relative lg:col-span-2">
              <span className="sr-only">Search public letters</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 vexa-text-muted" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by title, artist, or fandom name…"
                className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-bg-elevated)] pl-9 pr-3 text-xs focus:border-[#D9B978] focus:outline-none"
              />
            </label>

            <select
              value={recipientType}
              onChange={(e) => setRecipientType(e.target.value as typeof recipientType)}
              className="h-10 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-bg-elevated)] px-3 text-xs"
            >
              <option value="all">All recipient types</option>
              <option value="solo">Solo Artists</option>
              <option value="group">Music Groups</option>
              <option value="couple">On-Screen Couples</option>
            </select>

            <select
              value={filterArtist}
              onChange={(e) => setFilterArtist(e.target.value)}
              className="h-10 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-bg-elevated)] px-3 text-xs"
            >
              <option value="all">All {artists.length} nominees</option>
              {[...artists]
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
            </select>

            <div className="flex gap-2">
              <select
                value={filterCountry}
                onChange={(e) => setFilterCountry(e.target.value)}
                className="h-10 flex-1 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-bg-elevated)] px-2.5 text-xs"
              >
                <option value="all">All countries</option>
                {consentingCountries.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as typeof sortOrder)}
                className="h-10 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-bg-elevated)] px-2.5 text-xs"
              >
                <option value="latest">Latest</option>
                <option value="oldest">Oldest</option>
              </select>
            </div>
          </div>

          {publicLetters.length === 0 ? (
            <div className="vexa-panel rounded-2xl p-10 text-center text-xs vexa-text-muted">
              No approved public letters match your filters yet. Write the first letter to hang under an artist&apos;s tree!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {publicLetters.map((letter) => {
                const env = ENVELOPE_CATALOG.find((e) => e.id === letter.envelopeId) || ENVELOPE_CATALOG[0];
                const seal = WAX_SEAL_CATALOG.find((s) => s.id === letter.waxSealId) || WAX_SEAL_CATALOG[0];
                const locked = !isLettersRevealed;
                const identityLabel =
                  letter.privacy === 'anonymous'
                    ? 'Anonymous Fan'
                    : letter.showName === false
                      ? 'VEXA Fan'
                      : letter.authorName;
                const locLabel =
                  letter.privacy === 'named' && letter.showLocation && letter.countryLabel
                    ? letter.city
                      ? `${letter.city}, ${letter.countryLabel}`
                      : letter.countryLabel
                    : null;

                return (
                  <article
                    key={letter.id}
                    className="vexa-panel rounded-2xl overflow-hidden flex flex-col justify-between hover:border-[#D9B978]/60 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setReading(letter);
                        setReportMode(false);
                        setReportReason('');
                      }}
                      className="text-left p-5 space-y-3 cursor-pointer flex-1"
                    >
                      {/* Mini Envelope Visual */}
                      <div
                        className="rounded-xl p-3.5 border flex items-center justify-between gap-3"
                        style={{ backgroundColor: env.color, borderColor: env.border }}
                      >
                        <div className="min-w-0">
                          <p className="text-[10px] font-semibold" style={{ color: env.accent }}>
                            To {letter.artistName}
                          </p>
                          <p className="font-display text-lg font-semibold text-[#F1EAF3] truncate">
                            {locked ? '🔒 Sealed Fan Letter' : letter.title}
                          </p>
                        </div>
                        <span
                          className="h-8 w-8 rounded-full flex items-center justify-center text-white text-xs shrink-0 shadow"
                          style={{ backgroundColor: seal.color }}
                        >
                          {locked ? '🔒' : seal.glyph}
                        </span>
                      </div>

                      {locked ? (
                        <p className="text-xs italic vexa-text-muted flex items-center gap-1.5">
                          <Lock className="h-3.5 w-3.5 text-[#D9B978] shrink-0" />
                          <span>Sealed Fan Letter · Unlocks on Dec 31st</span>
                        </p>
                      ) : (
                        <p className="text-xs leading-relaxed vexa-text-muted line-clamp-3">
                          {letter.body}
                        </p>
                      )}
                    </button>

                    <div className="px-5 py-3 border-t border-[var(--vexa-border)] flex items-center justify-between gap-2 text-[11px] vexa-text-muted">
                      <span className="truncate">
                        {identityLabel}
                        {locLabel ? ` · ${locLabel}` : ''} · {letter.createdAt}
                      </span>
                      <button
                        type="button"
                        onClick={() => openTreeForArtist(letter.artistId)}
                        className="inline-flex items-center gap-1 text-[#D9B978] font-semibold hover:underline cursor-pointer shrink-0"
                      >
                        <Trees className="h-3 w-3" />
                        <span>Tree</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* COMPOSER */}
      {view === 'compose' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmit('Pending moderation');
            }}
            className="lg:col-span-7 vexa-panel rounded-2xl p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-semibold">
                {editingDraftId ? 'Edit Draft Letter' : 'Compose a Letter'}
              </h2>
              {recipientLockedFromTree && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#D9B978]">
                  <Lock className="h-3.5 w-3.5" />
                  Recipient locked to tree
                </span>
              )}
            </div>

            {composeError && (
              <div className="rounded-xl border border-[#E88DAF]/45 bg-[#9D3448]/18 p-3 text-xs text-[#FBD3E2]">
                {composeError}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium vexa-text-muted mb-1">
                Recipient (permanently locked after submission)
              </label>
              <select
                value={artistId}
                required
                disabled={recipientLockedFromTree}
                onChange={(e) => setArtistId(e.target.value)}
                className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-xs disabled:opacity-75"
              >
                <option value="">Select a nominee from all {artists.length}…</option>
                {[...artists]
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.country})
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium vexa-text-muted mb-1">Letter title</label>
              <input
                type="text"
                required
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="A note of gratitude for this season…"
                className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium vexa-text-muted mb-1">Your message</label>
              <textarea
                rows={6}
                required
                maxLength={3000}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write respectfully from the heart…"
                className="w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] p-3 text-sm"
              />
            </div>

            {/* Stationery, Envelope & Wax Seal */}
            <div className="space-y-3">
              <div>
                <p className="text-xs font-medium vexa-text-muted mb-1.5">
                  Stationery (basic stationery always free · zero priority for optional foil)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {STATIONERY_CATALOG.map((st) => {
                    const lockedPrem = Boolean(st.isPremium && st.productId && !serverOwnedItemIds.includes(st.productId));
                    return (
                      <div key={st.id} className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setStationeryId(st.id)}
                          className={`flex-1 rounded-lg border px-3 py-2 text-left text-xs cursor-pointer ${
                            stationeryId === st.id
                              ? 'border-[#D9B978] bg-[#D9B978]/14 text-[#EFD69F]'
                              : 'border-[var(--vexa-border)] bg-[var(--vexa-surface)]'
                          }`}
                        >
                          <span className="font-semibold block">{st.name}</span>
                          <span className="text-[10px] vexa-text-muted">{st.isPremium ? 'Optional cosmetic foil' : 'Free'}</span>
                        </button>
                        {lockedPrem && st.productId && (
                          <button
                            type="button"
                            onClick={() => openCheckout(st.productId!)}
                            className="h-full rounded-lg border border-[#D9B978]/50 px-2.5 text-[10px] font-semibold text-[#D9B978] cursor-pointer"
                          >
                            Buy
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium vexa-text-muted mb-1">Envelope design</label>
                  <select
                    value={envelopeId}
                    onChange={(e) => setEnvelopeId(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-xs"
                  >
                    {ENVELOPE_CATALOG.map((env) => (
                      <option key={env.id} value={env.id}>{env.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium vexa-text-muted mb-1">Wax seal</label>
                  <select
                    value={waxSealId}
                    onChange={(e) => setWaxSealId(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-xs"
                  >
                    {WAX_SEAL_CATALOG.map((s) => (
                      <option key={s.id} value={s.id}>{s.glyph} {s.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Identity & Visibility */}
            <div className="rounded-xl bg-[var(--vexa-surface)] p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(
                  [
                    { id: 'named', label: 'Public', icon: Globe },
                    { id: 'anonymous', label: 'Anonymous Public', icon: Eye },
                    { id: 'private', label: 'Private (Only You)', icon: Lock },
                  ] as const
                ).map((opt) => {
                  const Icon = opt.icon;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPrivacy(opt.id)}
                      className={`flex items-center justify-center gap-1.5 h-9 rounded-lg border text-xs font-semibold cursor-pointer ${
                        privacy === opt.id
                          ? 'border-[#D9B978] bg-[#D9B978]/18 text-[#EFD69F]'
                          : 'border-[var(--vexa-border)] vexa-text-muted'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              {privacy !== 'anonymous' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={signature}
                    onChange={(e) => setSignature(e.target.value)}
                    placeholder="Your fandom / display name"
                    className="h-9 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-bg-elevated)] px-3 text-xs"
                  />
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City (optional)"
                    className="h-9 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-bg-elevated)] px-3 text-xs"
                  />
                  <input
                    type="text"
                    value={countryLabel}
                    onChange={(e) => setCountryLabel(e.target.value)}
                    placeholder="Country (optional)"
                    className="h-9 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-bg-elevated)] px-3 text-xs"
                  />
                </div>
              )}

              {privacy !== 'anonymous' && (
                <div className="flex flex-wrap gap-4 text-xs">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={showName} onChange={(e) => setShowName(e.target.checked)} />
                    <span>Show my name</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={showLocation} onChange={(e) => setShowLocation(e.target.checked)} />
                    <span>Show my city/country publicly</span>
                  </label>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="submit"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#D9B978] px-5 text-xs font-semibold text-[#17121F] hover:bg-[#EFD69F] cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Seal &amp; Submit (Locks Recipient)</span>
              </button>
              <button
                type="button"
                onClick={() => handleSubmit('Draft')}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-[var(--vexa-border)] px-5 text-xs font-semibold cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Save Editable Draft</span>
              </button>
            </div>
          </form>

          {/* Live Finished-Letter Preview */}
          <div className="lg:col-span-5 space-y-4">
            <div
              className="rounded-2xl border p-4 flex items-center justify-between gap-3"
              style={{ backgroundColor: activeEnvelope.color, borderColor: activeEnvelope.border }}
            >
              <div>
                <p className="text-[10px] font-semibold" style={{ color: activeEnvelope.accent }}>
                  Envelope Preview · To {selectedArtist?.name || 'Choose a nominee'}
                </p>
                <p className="font-display text-xl font-semibold text-[#F1EAF3]">
                  {title || 'Untitled Letter'}
                </p>
              </div>
              <span
                className="h-10 w-10 rounded-full flex items-center justify-center text-white text-sm shadow-md"
                style={{ backgroundColor: activeSeal.color }}
              >
                {activeSeal.glyph}
              </span>
            </div>

            <div className={`rounded-2xl p-6 shadow-xl ${THEME_CLASS[activeStationery.theme]}`}>
              <p className="text-xs opacity-70">Dear {selectedArtist?.name || '…'},</p>
              <h3 className="mt-2 font-display text-2xl font-semibold">
                {title || 'Your letter title appears here'}
              </h3>
              <p className="mt-3 text-sm leading-relaxed whitespace-pre-line min-h-[120px]">
                {body || 'Start typing to preview your finished keepsake parchment before sealing.'}
              </p>
              <p className="mt-5 text-xs font-semibold">
                — {privacy === 'anonymous' ? 'Anonymous Fan' : showName ? signature || user?.displayName || 'VEXA Fan' : 'VEXA Fan'}
                {privacy === 'named' && showLocation && countryLabel ? ` (${city ? `${city}, ` : ''}${countryLabel})` : ''}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* MY LETTERS (Drafts, Locked Submitted, Withdraw & Replace) */}
      {view === 'mine' && (
        <div className="space-y-4">
          {myLetters.length === 0 ? (
            <div className="vexa-panel rounded-2xl p-10 text-center text-xs vexa-text-muted">
              You have not drafted or submitted any letters yet.
            </div>
          ) : (
            myLetters.map((letter) => (
              <article key={letter.id} className="vexa-panel rounded-2xl p-5 space-y-2.5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#D9B978] font-semibold">
                      To {letter.artistName} {letter.isLocked ? '· 🔒 Recipient Locked' : '· Editable Draft'}
                    </p>
                    <h3 className="font-display text-2xl font-semibold">
                      {letter.isLocked && !isLettersRevealed ? '🔒 Sealed Fan Letter' : letter.title}
                    </h3>
                    <p className="text-[11px] vexa-text-muted">
                      Status: <strong className="text-[#B98AE8]">{letter.status}</strong> · Privacy: {letter.privacy} · {letter.createdAt}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {!letter.isLocked && letter.status === 'Draft' && (
                      <button
                        type="button"
                        onClick={() => handleLoadDraft(letter)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#D9B978] px-3 text-xs font-semibold text-[#17121F] cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>Edit Draft</span>
                      </button>
                    )}
                    {letter.isLocked && letter.status !== 'Removed' && (
                      <button
                        type="button"
                        onClick={() => withdrawLetter(letter.id)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E88DAF]/45 px-3 text-xs text-[#E88DAF] cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Withdraw</span>
                      </button>
                    )}
                    {letter.status === 'Removed' && (
                      <button
                        type="button"
                        onClick={() => handleReplaceWithdrawn(letter)}
                        className="h-8 rounded-lg border border-[#D9B978]/50 px-3 text-xs font-semibold text-[#D9B978] cursor-pointer"
                      >
                        Submit Replacement
                      </button>
                    )}
                    {letter.isLocked && (
                      <button
                        type="button"
                        onClick={() =>
                          setMotionState({ mode: 'closing', artistName: letter.artistName, autoCloseMs: 0 })
                        }
                        className="vexa-press inline-flex h-8 items-center gap-1 rounded-lg border border-[#D9B978]/45 px-3 text-xs text-[#EFD69F] hover:bg-[#D9B978] hover:text-[#17121F] cursor-pointer"
                      >
                        <Film className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Keepsake Video</span>
                      </button>
                    )}
                  </div>
                </div>
                {letter.isLocked && !isLettersRevealed ? (
                  <p className="text-xs italic text-[#EFD69F]/90 flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5 shrink-0" />
                    <span>Sealed inside {letter.artistName}&apos;s tree until {new Date(letterRevealDate).toLocaleDateString()}. No one can read sealed letters before Reveal Day.</span>
                  </p>
                ) : (
                  <p className="text-xs vexa-text-muted whitespace-pre-line">{letter.body}</p>
                )}
                {letter.moderationNote && (
                  <p className="text-[11px] text-[#E88DAF]">Note: {letter.moderationNote}</p>
                )}
              </article>
            ))
          )}
        </div>
      )}

      {/* READER MODAL */}
      {reading && (() => {
        const locked = !isLettersRevealed;
        return (
          <div
            className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0D0914]/84 backdrop-blur-sm p-4"
            onClick={() => setReading(null)}
            role="dialog"
            aria-modal="true"
          >
            <div
              className="w-full max-w-xl rounded-2xl overflow-hidden shadow-2xl border border-[#D9B978]/50"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-[#1C1426] px-6 py-4 flex items-center justify-between gap-3 border-b border-[var(--vexa-border)]">
                <div>
                  <p className="text-[11px] text-[#D9B978]">To {reading.artistName}</p>
                  <h2 className="font-display text-2xl font-semibold text-[#F1EAF3]">
                    {locked ? '🔒 Sealed Fan Letter' : reading.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setReading(null)}
                  className="h-8 w-8 rounded-lg border border-[var(--vexa-border)] flex items-center justify-center cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {locked ? (
                <div className="bg-[#17121F] p-8 text-center space-y-3">
                  <Lock className="mx-auto h-8 w-8 text-[#D9B978]" />
                  <h3 className="font-display text-2xl text-[#EFD69F]">
                    🔒 Sealed Fan Letter — Unlocks on Dec 31st!
                  </h3>
                  <p className="text-xs vexa-text-muted max-w-sm mx-auto">
                    This envelope and message stay completely hidden until Reveal Day on{' '}
                    <strong>{new Date(letterRevealDate).toLocaleDateString()}</strong> ({revealCountdown}).
                  </p>
                </div>
              ) : (
                <div className={`p-7 space-y-4 ${THEME_CLASS[reading.theme]}`}>
                  <p className="text-sm leading-relaxed whitespace-pre-line">{reading.body}</p>
                  <p className="text-xs font-semibold">
                    — {reading.privacy === 'anonymous' ? 'Anonymous Fan' : reading.showName === false ? 'VEXA Fan' : reading.authorName}
                    {reading.privacy === 'named' && reading.showLocation && reading.countryLabel
                      ? ` · ${reading.city ? `${reading.city}, ` : ''}${reading.countryLabel}`
                      : ''}
                  </p>
                </div>
              )}

              <div className="bg-[#1C1426] px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--vexa-border)] text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setReading(null);
                    openTreeForArtist(reading.artistId);
                  }}
                  className="inline-flex items-center gap-1.5 text-[#D9B978] font-semibold hover:underline cursor-pointer"
                >
                  <Trees className="h-3.5 w-3.5" />
                  <span>Visit {reading.artistName}&apos;s Tree</span>
                </button>

                {reading.privacy !== 'private' && !reading.isOwn && (
                  <button
                    type="button"
                    onClick={() => setReportMode((v) => !v)}
                    className="inline-flex items-center gap-1 text-[#E88DAF] hover:underline cursor-pointer"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    <span>Report</span>
                  </button>
                )}
              </div>

              {reportMode && (
                <div className="bg-[#17121F] px-6 py-3 flex items-center gap-2 border-t border-[var(--vexa-border)]">
                  <input
                    type="text"
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    placeholder="Reason for reporting this letter…"
                    className="h-9 flex-1 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      reportLetter(reading.id, reportReason || 'Inappropriate content');
                      setReportMode(false);
                      setReportReason('');
                    }}
                    className="h-9 rounded-lg bg-[#9D3448] px-3 text-xs font-semibold text-white cursor-pointer"
                  >
                    Send Report
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
};
