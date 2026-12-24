import React, { useMemo, useState } from 'react';
import {
  Gift,
  Star,
  Heart,
  Sparkles,
  Trees,
  ShoppingBag,
  Trophy,
  MessageSquare,
  Undo2,
  Redo2,
  Trash2,
  Flag,
  ShieldCheck,
  Search,
  Users,
  Plus,
  ArrowLeft,
  Lock,
  Globe,
  X,
} from 'lucide-react';
import { useVexa } from '../context/VexaContext';
import { useChristmas } from '../context/ChristmasContext';
import {
  ADVENT_DAYS,
  CHALLENGE_CATEGORIES,
  CHRISTMAS_MEDIA,
  CHRISTMAS_TRIVIA,
  DAILY_FREE_DECORATIONS,
  PREMIUM_COLLECTIONS,
  TREE_MILESTONES,
  type ChallengeTreeEntry,
  type TreeContribution,
} from '../data/christmasData';
import { COUNTRY_FLAGS, type Artist } from '../types/vexa';
import { HoloCrest } from './HoloCrest';
import { AddArtistModal } from './AddArtistModal';

type WinterTab =
  | 'overview'
  | 'trees'
  | 'store'
  | 'challenge'
  | 'gallery'
  | 'arcade';

const TreeVisualSVG: React.FC<{
  themeColor?: 'evergreen' | 'plum' | 'ivory' | 'velvet';
  topper?: string;
  lightsOn?: boolean;
  ornaments: Array<{
    id?: string;
    glyph: string;
    color: string;
    xPct: number;
    yPct: number;
    label?: string;
    isPreview?: boolean;
  }>;
  selectedOrnamentId?: string | null;
  onOrnamentClick?: (id: string) => void;
  onPlaceClick?: (xPct: number, yPct: number) => void;
}> = ({
  themeColor = 'evergreen',
  topper = '★',
  lightsOn = true,
  ornaments,
  selectedOrnamentId,
  onOrnamentClick,
  onPlaceClick,
}) => {
  const fills = {
    evergreen: ['#1E5F48', '#174C3A', '#103629'],
    plum: ['#3B264C', '#2B1A3A', '#1B1126'],
    ivory: ['#E9E3DC', '#CFC5B8', '#B5A898'],
    velvet: ['#6E2130', '#4F1622', '#350D16'],
  }[themeColor];

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!onPlaceClick) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const yPct = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    onPlaceClick(Math.min(82, Math.max(18, xPct)), Math.min(86, Math.max(18, yPct)));
  };

  return (
    <div
      onClick={handleClick}
      className={`relative mx-auto w-full max-w-[360px] aspect-[4/5] select-none ${
        onPlaceClick ? 'cursor-crosshair' : ''
      }`}
    >
      <svg viewBox="0 0 320 400" className="h-full w-full drop-shadow-2xl">
        <defs>
          <radialGradient id={`treeAura-${themeColor}`} cx="50%" cy="42%" r="55%">
            <stop offset="0%" stopColor="#D9B978" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#17121F" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="160" cy="180" rx="140" ry="160" fill={`url(#treeAura-${themeColor})`} />
        {/* Trunk */}
        <rect x="142" y="328" width="36" height="44" rx="6" fill="#4A2F1D" />
        {/* Layered Pine Silhouette */}
        <polygon points="160,126 52,334 268,334" fill={fills[2]} />
        <polygon points="160,86 76,262 244,262" fill={fills[1]} />
        <polygon points="160,48 98,196 222,196" fill={fills[0]} />
        {/* Gold Garland Curves */}
        {lightsOn && (
          <g fill="none" stroke="#EFD69F" strokeWidth="1.6" strokeDasharray="4 6" opacity="0.85">
            <path d="M122,148 Q160,174 198,148" />
            <path d="M98,218 Q160,254 222,218" />
            <path d="M76,288 Q160,330 244,288" />
          </g>
        )}
        {/* Tree Topper */}
        <text
          x="160"
          y="42"
          textAnchor="middle"
          fontSize="34"
          fill="#EFD69F"
          style={{ filter: 'drop-shadow(0 0 8px rgba(239,214,159,0.75))' }}
        >
          {topper}
        </text>
      </svg>

      {/* Placed Fan Ornaments & Gifts (clickable on-tree to inspect gift/public message) */}
      {ornaments.map((orn, idx) => {
        const clickable = Boolean(onOrnamentClick && orn.id && !orn.isPreview);
        const isSelected = Boolean(selectedOrnamentId && orn.id === selectedOrnamentId);
        return clickable ? (
          <button
            key={orn.id || idx}
            type="button"
            title={orn.label || 'View gift'}
            onClick={(e) => {
              e.stopPropagation();
              if (orn.id) onOrnamentClick?.(orn.id);
            }}
            style={{
              left: `${orn.xPct}%`,
              top: `${orn.yPct}%`,
              color: orn.color,
              transform: isSelected
                ? 'translate(-50%, -50%) scale(1.38)'
                : 'translate(-50%, -50%)',
              textShadow: `0 0 ${isSelected ? '16px' : '10px'} ${orn.color}`,
            }}
            className={`absolute text-2xl leading-none transition-transform hover:scale-125 cursor-pointer rounded-full p-0.5 ${
              isSelected ? 'ring-2 ring-[#EFD69F] bg-[#17121F]/65' : ''
            }`}
          >
            {orn.glyph}
          </button>
        ) : (
          <span
            key={orn.id || idx}
            title={orn.label || 'Ornament'}
            style={{
              left: `${orn.xPct}%`,
              top: `${orn.yPct}%`,
              color: orn.color,
              transform: 'translate(-50%, -50%)',
              textShadow: `0 0 10px ${orn.color}`,
            }}
            className={`pointer-events-none absolute text-xl leading-none transition-transform ${
              orn.isPreview ? 'ring-2 ring-dashed ring-[#EFD69F]/75 rounded-full p-1 bg-[#17121F]/40' : ''
            }`}
          >
            {orn.glyph}
          </span>
        );
      })}
    </div>
  );
};

export const WinterPremierePage: React.FC = () => {
  const { artists, communities, setRoute, user, pushToast, setSelectedArtistId } = useVexa();
  const {
    dailyDecRemaining,
    dailyDecUsed,
    dailyDecLimit,
    adventClaimedDays,
    claimAdventDay,
    mysteryGiftClaimedToday,
    claimMysteryGift,
    favouriteTreeIds,
    toggleFavouriteTree,
    recentTreeIds,
    markTreeVisited,
    treeContributions,
    submitTreeContribution,
    withdrawOwnContribution,
    ownedPremiumIds,
    unlockSandboxPremium,
    challengeEntries,
    hasSubmittedChallenge,
    submitChallengeEntry,
    hasVotedChallenge,
    voteChallengeEntry,
  } = useChristmas();

  const [tab, setTab] = useState<WinterTab>('overview');
  const [treeStep, setTreeStep] = useState<'picker' | 'decorate'>('picker');
  const [treeSearch, setTreeSearch] = useState('');
  const [treeRegion, setTreeRegion] = useState<string>('All');
  const [selectedTreeArtistId, setSelectedTreeArtistId] = useState<string>('couple-3');
  const [selectedDecId, setSelectedDecId] = useState<string>(DAILY_FREE_DECORATIONS[0].id);
  const [placedCoords, setPlacedCoords] = useState<{ x: number; y: number }>({ x: 50, y: 48 });
  const [msg, setMsg] = useState('');
  const [isPublicNote, setIsPublicNote] = useState(false);
  const [contribName, setContribName] = useState(user?.displayName || '');
  const [city, setCity] = useState('');
  const [countryLabel, setCountryLabel] = useState('');
  const [showName, setShowName] = useState(true);
  const [showLocation, setShowLocation] = useState(true);
  const [giftResult, setGiftResult] = useState<string>('');
  const [inspectedGiftId, setInspectedGiftId] = useState<string | null>(null);
  const [showAddArtist, setShowAddArtist] = useState(false);

  // Personal 1-Day Challenge Studio
  const [chgArtistId, setChgArtistId] = useState('couple-3');
  const [chgTitle, setChgTitle] = useState('');
  const [chgCategory, setChgCategory] = useState<ChallengeTreeEntry['category']>('Most Magical Tree');
  const [chgTheme, setChgTheme] = useState<ChallengeTreeEntry['themeColor']>('evergreen');
  const [chgTopper, setChgTopper] = useState<ChallengeTreeEntry['topper']>('★');
  const [chgDedication, setChgDedication] = useState('');
  const [chgHistory, setChgHistory] = useState<
    Array<Array<{ glyph: string; color: string; x: number; y: number; size: number }>>
  >([[]]);
  const [chgHistIdx, setChgHistIdx] = useState(0);
  const [chgActiveDec, setChgActiveDec] = useState(DAILY_FREE_DECORATIONS[1]);
  const [galleryFilter, setGalleryFilter] = useState<string>('All');

  // Christmas Trivia
  const [ctIdx, setCtIdx] = useState(0);
  const [ctPick, setCtPick] = useState<number | null>(null);

  const selectedTreeArtist =
    artists.find((a) => a.id === selectedTreeArtistId) || artists[0];

  const allDecs = useMemo(
    () => [
      ...DAILY_FREE_DECORATIONS,
      ...PREMIUM_COLLECTIONS.flatMap((c) => c.items.filter((i) => ownedPremiumIds.includes(i.id))),
    ],
    [ownedPremiumIds]
  );

  const activeDec = allDecs.find((d) => d.id === selectedDecId) || DAILY_FREE_DECORATIONS[0];

  const filteredTreeArtists = useMemo(() => {
    const q = treeSearch.trim().toLowerCase();
    return artists.filter((a) => {
      if (treeRegion === 'Saved' && !favouriteTreeIds.includes(a.id)) return false;
      else if (treeRegion === 'China & Taiwan' && a.country !== 'China' && a.country !== 'Taiwan') return false;
      else if (treeRegion !== 'All' && treeRegion !== 'Saved' && treeRegion !== 'China & Taiwan' && a.country !== treeRegion) return false;
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.country.toLowerCase().includes(q) ||
        (a.partners || []).some((p) => p.toLowerCase().includes(q))
      );
    });
  }, [artists, favouriteTreeIds, treeRegion, treeSearch]);

  const approvedForTree = useMemo(
    () =>
      treeContributions.filter(
        (c) => c.artistId === selectedTreeArtist.id && c.status === 'Approved'
      ),
    [selectedTreeArtist.id, treeContributions]
  );

  // Strict privacy: only show messages on this tree if public OR written by current user
  const visibleMessagesForTree = useMemo(
    () =>
      approvedForTree.filter(
        (c) => Boolean(c.isPublic) || Boolean(c.isOwn)
      ),
    [approvedForTree]
  );

  const inspectedGift: TreeContribution | null = useMemo(
    () => approvedForTree.find((c) => c.id === inspectedGiftId) || null,
    [approvedForTree, inspectedGiftId]
  );

  const myPendingForTree = useMemo(
    () =>
      treeContributions.filter(
        (c) => c.artistId === selectedTreeArtist.id && c.isOwn && c.status === 'Pending'
      ),
    [selectedTreeArtist.id, treeContributions]
  );

  const treeCountries = useMemo(() => {
    const set = new Set<string>();
    for (const c of approvedForTree) {
      if (c.isPublic && c.showLocation && c.countryLabel) set.add(c.countryLabel);
    }
    return set.size;
  }, [approvedForTree]);

  const linkedCommunity = communities.find((c) => c.artistId === selectedTreeArtist.id);

  const handleOpenTree = (artistId: string) => {
    setSelectedTreeArtistId(artistId);
    setInspectedGiftId(null);
    markTreeVisited(artistId);
    setTreeStep('decorate');
    setTab('trees');
  };

  const handleAddedArtist = (artist: Artist) => {
    setSelectedTreeArtistId(artist.id);
    setInspectedGiftId(null);
    markTreeVisited(artist.id);
    setTreeStep('decorate');
    setTab('trees');
  };

  const handleContribute = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = submitTreeContribution({
      artistId: selectedTreeArtist.id,
      artistName: selectedTreeArtist.name,
      decorationId: activeDec.id,
      decorationName: activeDec.name,
      decorationGlyph: activeDec.glyph,
      decorationColor: activeDec.color,
      xPct: placedCoords.x,
      yPct: placedCoords.y,
      message: msg,
      contributorName: contribName,
      city,
      countryLabel,
      showName,
      showLocation,
      isPublic: isPublicNote,
      isPremium: Boolean(activeDec.isPremium),
    });
    if (ok) {
      setMsg('');
      setIsPublicNote(false);
    }
  };

  // Challenge Undo / Redo
  const chgOrnaments = chgHistory[chgHistIdx] || [];
  const addChallengeOrnament = (x: number, y: number) => {
    const next = [
      ...chgOrnaments,
      { glyph: chgActiveDec.glyph, color: chgActiveDec.color, x, y, size: 18 },
    ];
    const sliced = chgHistory.slice(0, chgHistIdx + 1);
    setChgHistory([...sliced, next]);
    setChgHistIdx(sliced.length);
  };

  const chgUndo = () => setChgHistIdx((i) => Math.max(0, i - 1));
  const chgRedo = () => setChgHistIdx((i) => Math.min(chgHistory.length - 1, i + 1));
  const chgClear = () => {
    const sliced = chgHistory.slice(0, chgHistIdx + 1);
    setChgHistory([...sliced, []]);
    setChgHistIdx(sliced.length);
  };

  const handleSubmitChallenge = (e: React.FormEvent) => {
    e.preventDefault();
    const art = artists.find((a) => a.id === chgArtistId) || artists[0];
    if (!chgTitle.trim()) return;
    submitChallengeEntry({
      title: chgTitle.trim(),
      artistId: art.id,
      artistName: art.name,
      creatorName: user?.displayName || 'Fan Artist',
      category: chgCategory,
      themeColor: chgTheme,
      topper: chgTopper,
      dedication: chgDedication.trim() || `Decorated with love for ${art.name}.`,
      ornaments: chgOrnaments,
    });
    setChgTitle('');
    setChgDedication('');
  };

  // Strictly enforce privacy: Global Contributor Gallery ONLY shows Approved PUBLIC messages
  const approvedGallery = useMemo(() => {
    return treeContributions.filter((c) => {
      if (c.status !== 'Approved' || !c.isPublic || !c.message.trim()) return false;
      if (galleryFilter !== 'All' && c.countryLabel !== galleryFilter) return false;
      return true;
    });
  }, [galleryFilter, treeContributions]);

  const galleryCountries = useMemo(() => {
    const s = new Set<string>();
    treeContributions.forEach((c) => {
      if (c.status === 'Approved' && c.isPublic && c.showLocation && c.countryLabel) s.add(c.countryLabel);
    });
    return ['All', ...Array.from(s)];
  }, [treeContributions]);

  const currentMilestone =
    TREE_MILESTONES.find((m) => approvedForTree.length < m.threshold) ||
    TREE_MILESTONES[TREE_MILESTONES.length - 1];
  const milestonePct = Math.min(
    100,
    Math.round((approvedForTree.length / currentMilestone.threshold) * 100)
  );

  const curTrivia = CHRISTMAS_TRIVIA[ctIdx % CHRISTMAS_TRIVIA.length];

  return (
    <div className="space-y-8 vexa-page-enter">
      {/* Winter Premiere Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#D9B978]/50 min-h-[250px] flex items-end">
        <img
          src={CHRISTMAS_MEDIA.winterWonderland}
          alt="VEXA Winter Premiere gala conservatory"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#17121F]/95 via-[#174C3A]/55 to-[#17121F]/45"
        />
        <div className="relative z-10 p-7 sm:p-9 w-full flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.18em] text-[#EFD69F] uppercase">
              Limited-Edition Seasonal Event
            </p>
            <h1 className="mt-2 font-display text-4xl sm:text-5xl font-semibold text-[#F1EAF3] leading-tight">
              VEXA Winter Premiere
            </h1>
            <p className="mt-1 font-display italic text-xl text-[#D9B978]">
              A Season of Stars
            </p>
            <p className="mt-2 text-xs text-[#E9E3DC]/90">
              Every artist, group &amp; couple gets a shared Christmas tree. Seasonal rewards and decorations remain strictly separate from official VEXA award votes.
            </p>
          </div>
          <div className="shrink-0 rounded-xl bg-[#17121F]/80 border border-[#D9B978]/45 px-5 py-3.5 backdrop-blur-md">
            <p className="text-[11px] text-[#EFD69F]">Daily Free Decorations (IST)</p>
            <p className="mt-0.5 font-mono text-2xl font-semibold text-[#F1EAF3] tabular-nums">
              {dailyDecRemaining} / {dailyDecLimit}
            </p>
            <p className="text-[10px] text-[#E9E3DC]/75">
              {dailyDecUsed} used today · Resets midnight IST
            </p>
          </div>
        </div>
      </section>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'overview', label: 'Advent & Gifts', icon: Gift },
            { id: 'trees', label: `Shared Artist Trees (${artists.length})`, icon: Trees },
            { id: 'store', label: 'Premium Store', icon: ShoppingBag },
            { id: 'challenge', label: '1-Day Tree Challenge', icon: Trophy },
            { id: 'gallery', label: 'Public Wishes', icon: MessageSquare },
            { id: 'arcade', label: 'Christmas Quiz', icon: Sparkles },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex h-10 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                tab === item.id
                  ? 'bg-[#174C3A] text-[#EFD69F] border border-[#D9B978]/60'
                  : 'vexa-panel hover:border-[#D9B978]/50'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* OVERVIEW & ADVENT CALENDAR */}
      {tab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Mystery Gift of the Day */}
            <div className="lg:col-span-5 vexa-panel-gold rounded-2xl p-6 flex flex-col justify-between gap-5">
              <div>
                <p className="text-xs font-medium text-[#E88DAF]">Free Daily Reward</p>
                <h2 className="mt-1 font-display text-3xl font-semibold">
                  Mystery Gift of the Day
                </h2>
                <p className="mt-2 text-xs vexa-text-muted">
                  One free non-monetary seasonal surprise each day. Zero paid random prize mechanics.
                </p>
              </div>
              <div className="py-5 flex flex-col items-center justify-center rounded-xl bg-gradient-to-br from-[#174C3A]/35 via-[#17121F]/40 to-[#9D3448]/35 border border-[#D9B978]/30">
                <Gift className="h-12 w-12 text-[#EFD69F]" aria-hidden="true" />
                {giftResult && (
                  <p className="mt-3 text-xs font-semibold text-[#D9B978] text-center px-3">
                    {giftResult}
                  </p>
                )}
              </div>
              <button
                type="button"
                disabled={mysteryGiftClaimedToday}
                onClick={() => {
                  const res = claimMysteryGift();
                  if (res) setGiftResult(res.label);
                }}
                className="h-11 w-full rounded-xl bg-[#9D3448] text-[#F1EAF3] text-xs font-semibold hover:opacity-95 disabled:opacity-45 cursor-pointer"
              >
                {mysteryGiftClaimedToday ? 'Opened Today — Return Tomorrow' : 'Open Mystery Gift'}
              </button>
            </div>

            {/* Continue Decorating / Favourites */}
            <div className="lg:col-span-7 vexa-panel rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-3xl font-semibold">Continue Decorating</h2>
                <button
                  type="button"
                  onClick={() => {
                    setTreeStep('picker');
                    setTab('trees');
                  }}
                  className="text-xs font-semibold text-[#D9B978] hover:underline cursor-pointer"
                >
                  Choose from {artists.length} trees →
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {Array.from(new Set([...favouriteTreeIds, ...recentTreeIds]))
                  .slice(0, 6)
                  .map((id) => {
                    const art = artists.find((a) => a.id === id);
                    if (!art) return null;
                    const count = treeContributions.filter(
                      (c) => c.artistId === art.id && c.status === 'Approved'
                    ).length;
                    return (
                      <button
                        key={art.id}
                        type="button"
                        onClick={() => handleOpenTree(art.id)}
                        className="rounded-xl border border-[var(--vexa-border)] bg-[var(--vexa-surface)] p-3.5 text-left hover:border-[#D9B978]/60 transition-colors cursor-pointer flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="font-display text-xl font-semibold truncate">{art.name}</p>
                          <p className="text-[11px] vexa-text-muted">
                            {COUNTRY_FLAGS[art.country]} {art.country} · {count} ornaments
                          </p>
                        </div>
                        <span className="text-lg" aria-hidden="true">🎄</span>
                      </button>
                    );
                  })}
              </div>
            </div>
          </div>

          {/* 12-Day Advent Calendar */}
          <section className="vexa-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-3xl font-semibold">VEXA Advent Calendar</h2>
              <span className="font-mono text-xs text-[#D9B978] tabular-nums">
                {adventClaimedDays.length} / {ADVENT_DAYS.length} opened
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {ADVENT_DAYS.map((d) => {
                const claimed = adventClaimedDays.includes(d.day);
                return (
                  <button
                    key={d.day}
                    type="button"
                    disabled={claimed}
                    onClick={() => claimAdventDay(d.day, d.hearts, d.xp, d.label)}
                    className={`rounded-xl border p-4 text-center transition-colors ${
                      claimed
                        ? 'border-[#174C3A] bg-[#174C3A]/25 text-[#E9E3DC]'
                        : 'border-[#D9B978]/45 bg-gradient-to-b from-[#2E1A2A] to-[#1B1325] hover:border-[#EFD69F] cursor-pointer'
                    }`}
                  >
                    <p className="font-mono text-xs text-[#D9B978]">Day {String(d.day).padStart(2, '0')}</p>
                    <p className="mt-2 font-display text-lg font-semibold leading-tight">
                      {claimed ? 'Opened' : d.label}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* SHARED ARTIST & COUPLE CHRISTMAS TREES — 2-Step Flow: Choose Artist FIRST → Then Tree */}
      {tab === 'trees' && (
        treeStep === 'picker' ? (
          <section className="space-y-5">
            <div className="vexa-panel-gold rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#D9B978]">Step 1 of 2</p>
                <h2 className="mt-1 font-display text-3xl font-semibold">
                  Choose Your Artist or Couple First
                </h2>
                <p className="mt-1 text-xs vexa-text-muted">
                  Pick any artist below to open &amp; decorate their tree, or add your own artist right now.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddArtist(true)}
                className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-[#D9B978] px-5 text-xs font-semibold text-[#17121F] hover:bg-[#EFD69F] cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add Your Own Artist</span>
              </button>
            </div>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <label className="relative flex-1 max-w-md">
                <span className="sr-only">Search artist trees</span>
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 vexa-text-muted" />
                <input
                  type="text"
                  value={treeSearch}
                  onChange={(e) => setTreeSearch(e.target.value)}
                  placeholder={`Search all ${artists.length} artists & couples…`}
                  className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-bg-elevated)] pl-9 pr-3 text-xs focus:border-[#D9B978] focus:outline-none"
                />
              </label>

              <div className="flex flex-wrap gap-1.5">
                {['All', 'Saved', 'Thailand', 'South Korea', 'China & Taiwan', 'Japan', 'Philippines', 'Indonesia'].map((reg) => (
                  <button
                    key={reg}
                    type="button"
                    onClick={() => setTreeRegion(reg)}
                    className={`h-8 rounded-lg px-3 text-xs font-medium cursor-pointer transition-colors ${
                      treeRegion === reg
                        ? 'bg-[#174C3A] text-[#EFD69F] border border-[#D9B978]/50'
                        : 'vexa-panel vexa-text-muted hover:text-[var(--vexa-text)]'
                    }`}
                  >
                    {reg}
                  </button>
                ))}
              </div>
            </div>

            {filteredTreeArtists.length === 0 ? (
              <div className="vexa-panel rounded-2xl py-14 text-center space-y-3">
                <p className="font-display text-2xl">Couldn&apos;t find that artist?</p>
                <p className="text-xs vexa-text-muted">Add them yourself and start decorating their tree immediately.</p>
                <button
                  type="button"
                  onClick={() => setShowAddArtist(true)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#D9B978] px-4 text-xs font-semibold text-[#17121F] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Your Own Artist</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredTreeArtists.slice(0, 60).map((a) => {
                  const count = treeContributions.filter(
                    (c) => c.artistId === a.id && c.status === 'Approved'
                  ).length;
                  const isFav = favouriteTreeIds.includes(a.id);
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => handleOpenTree(a.id)}
                      className="vexa-panel rounded-2xl p-3.5 text-left hover:border-[#D9B978]/65 transition-all cursor-pointer flex items-center gap-3.5 group"
                    >
                      <div className="h-16 w-14 shrink-0 overflow-hidden rounded-xl border border-[#D9B978]/40 bg-[#1D1528]">
                        {a.is_couple && !a.image_url ? (
                          <div className="grid grid-cols-2 h-full w-full gap-px bg-[#D9B978]/30">
                            {a.partner_images?.[0] ? (
                              <img src={a.partner_images[0]} alt={a.partners?.[0] || a.name} referrerPolicy="no-referrer" className="h-full w-full object-cover object-[50%_14%]" />
                            ) : (
                              <HoloCrest name={a.partners?.[0] || 'A'} country={a.country} compact />
                            )}
                            {a.partner_images?.[1] ? (
                              <img src={a.partner_images[1]} alt={a.partners?.[1] || a.name} referrerPolicy="no-referrer" className="h-full w-full object-cover object-[50%_14%]" />
                            ) : (
                              <HoloCrest name={a.partners?.[1] || 'B'} country={a.country} variant="alt" compact />
                            )}
                          </div>
                        ) : a.image_url ? (
                          <img src={a.image_url} alt={a.name} referrerPolicy="no-referrer" className="h-full w-full object-cover object-[50%_14%]" />
                        ) : (
                          <HoloCrest name={a.name} country={a.country} compact />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <p className="font-display text-xl font-semibold truncate group-hover:text-[#EFD69F] transition-colors">
                            {a.name}
                          </p>
                          {isFav && <Star className="h-3.5 w-3.5 fill-[#D9B978] text-[#D9B978] shrink-0" />}
                        </div>
                        <p className="text-[11px] vexa-text-muted truncate">
                          {COUNTRY_FLAGS[a.country]} {a.country} · {count} gifts
                        </p>
                        <p className="mt-1 text-[10px] font-medium text-[#D9B978]">
                          {a.isFanAdded ? 'Fan-Added · ' : ''}Open Tree →
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        ) : (
          <div className="space-y-5">
            {/* Step 2 Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setInspectedGiftId(null);
                  setTreeStep('picker');
                }}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-bg-elevated)] px-4 text-xs font-semibold hover:border-[#D9B978] cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Choose Another Artist</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAddArtist(true)}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#B98AE8]/55 bg-[#B98AE8]/14 px-3.5 text-xs font-semibold text-[#B98AE8] hover:bg-[#B98AE8] hover:text-[#17121F] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Your Own Artist</span>
              </button>
            </div>

            <div className="vexa-panel-gold rounded-2xl p-6">
              {/* Header with Full-Face Portrait Frame */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 border-b border-[var(--vexa-border)] pb-5">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => setSelectedArtistId(selectedTreeArtist.id)}
                    className="h-24 w-20 shrink-0 overflow-hidden rounded-2xl border-2 border-[#D9B978]/65 bg-[#1C1426] cursor-pointer shadow-lg"
                  >
                    {selectedTreeArtist.is_couple && !selectedTreeArtist.image_url ? (
                      <div className="grid grid-cols-2 h-full w-full gap-px bg-[#D9B978]/35">
                        {selectedTreeArtist.partner_images?.[0] ? (
                          <img
                            src={selectedTreeArtist.partner_images[0]}
                            alt={selectedTreeArtist.partners?.[0] || selectedTreeArtist.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover object-[50%_14%]"
                          />
                        ) : (
                          <HoloCrest name={selectedTreeArtist.partners?.[0] || 'A'} country={selectedTreeArtist.country} compact />
                        )}
                        {selectedTreeArtist.partner_images?.[1] ? (
                          <img
                            src={selectedTreeArtist.partner_images[1]}
                            alt={selectedTreeArtist.partners?.[1] || selectedTreeArtist.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover object-[50%_14%]"
                          />
                        ) : (
                          <HoloCrest name={selectedTreeArtist.partners?.[1] || 'B'} country={selectedTreeArtist.country} variant="alt" compact />
                        )}
                      </div>
                    ) : selectedTreeArtist.image_url ? (
                      <img
                        src={selectedTreeArtist.image_url}
                        alt={selectedTreeArtist.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-[50%_14%]"
                      />
                    ) : (
                      <HoloCrest name={selectedTreeArtist.name} country={selectedTreeArtist.country} compact />
                    )}
                  </button>
                  <div>
                    <p className="text-xs text-[#D9B978]">Shared Holiday Tree · Step 2 of 2</p>
                    <h2 className="font-display text-3xl font-semibold leading-tight">
                      {selectedTreeArtist.name}
                    </h2>
                    <p className="text-xs vexa-text-muted">
                      {COUNTRY_FLAGS[selectedTreeArtist.country]} {selectedTreeArtist.country} · {approvedForTree.length} ornaments · {treeCountries} countries sharing public notes
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => toggleFavouriteTree(selectedTreeArtist.id)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--vexa-border)] px-3 text-xs cursor-pointer"
                  >
                    <Star
                      className={`h-3.5 w-3.5 ${
                        favouriteTreeIds.includes(selectedTreeArtist.id)
                          ? 'fill-[#D9B978] text-[#D9B978]'
                          : ''
                      }`}
                    />
                    <span>{favouriteTreeIds.includes(selectedTreeArtist.id) ? 'Saved' : 'Favourite'}</span>
                  </button>
                  {linkedCommunity && (
                    <button
                      type="button"
                      onClick={() => setRoute('communities')}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E88DAF]/45 px-3 text-xs text-[#E88DAF] cursor-pointer"
                    >
                      <Users className="h-3.5 w-3.5" />
                      <span>Community</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Milestone Progress */}
              <div className="mt-4">
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-[#EFD69F]">Next Milestone: {currentMilestone.label}</span>
                  <span className="font-mono tabular-nums">
                    {approvedForTree.length} / {currentMilestone.threshold}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--vexa-surface)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#174C3A] via-[#D9B978] to-[#9D3448]"
                    style={{ width: `${milestonePct}%` }}
                  />
                </div>
              </div>

              {/* Tree + Contribute Form */}
              <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-6 space-y-3">
                  <div className="rounded-2xl bg-[#13101B] border border-[var(--vexa-border)] p-4">
                    <TreeVisualSVG
                      themeColor="evergreen"
                      lightsOn={approvedForTree.length >= 1}
                      selectedOrnamentId={inspectedGiftId}
                      onOrnamentClick={(id) => setInspectedGiftId(id)}
                      ornaments={[
                        ...approvedForTree.map((c) => ({
                          id: c.id,
                          glyph: c.decorationGlyph,
                          color: c.decorationColor,
                          xPct: c.xPct,
                          yPct: c.yPct,
                          label:
                            c.isPublic || c.isOwn
                              ? `${c.decorationName} — click to view`
                              : `${c.decorationName} (Private message)`,
                        })),
                        {
                          id: 'preview',
                          glyph: activeDec.glyph,
                          color: activeDec.color,
                          xPct: placedCoords.x,
                          yPct: placedCoords.y,
                          label: 'Your placement preview',
                          isPreview: true,
                        },
                      ]}
                      onPlaceClick={(x, y) => setPlacedCoords({ x, y })}
                    />
                    <p className="mt-2 text-center text-[11px] text-[#C8BCD4]">
                      Click anywhere on the tree to move your gift · Click any ornament to view its gift details.
                    </p>
                  </div>

                  {/* On-Tree Gift & Privacy-Aware Message Viewer */}
                  {inspectedGift && (
                    <div className="rounded-xl border border-[#D9B978]/50 bg-[#1B1426] p-4 space-y-1.5 vexa-page-enter">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span className="text-xl" style={{ color: inspectedGift.decorationColor }}>
                            {inspectedGift.decorationGlyph}
                          </span>
                          <div>
                            <p className="text-xs font-semibold text-[#EFD69F]">{inspectedGift.decorationName}</p>
                            <p className="text-[10px] text-[#C8BCD4] inline-flex items-center gap-1">
                              {inspectedGift.isPublic ? (
                                <>
                                  <Globe className="h-3 w-3 text-[#D9B978]" />
                                  <span>Public on {selectedTreeArtist.name}&apos;s tree</span>
                                </>
                              ) : (
                                <>
                                  <Lock className="h-3 w-3 text-[#B98AE8]" />
                                  <span>{inspectedGift.isOwn ? 'Private — only visible to you' : 'Private gift message'}</span>
                                </>
                              )}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setInspectedGiftId(null)}
                          aria-label="Close gift preview"
                          className="text-[#B7A8C6] hover:text-white cursor-pointer"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                      {inspectedGift.isPublic || inspectedGift.isOwn ? (
                        <>
                          <p className="pt-1.5 text-sm text-[#F1EAF3]">
                            {inspectedGift.message || `Left a ${inspectedGift.decorationName} for ${selectedTreeArtist.name}.`}
                          </p>
                          <p className="text-[11px] text-[#B7A8C6]">
                            — {inspectedGift.showName ? inspectedGift.contributorName : 'Anonymous Fan'}
                            {inspectedGift.showLocation && (inspectedGift.city || inspectedGift.countryLabel)
                              ? `, ${[inspectedGift.city, inspectedGift.countryLabel].filter(Boolean).join(', ')}`
                              : ''}
                          </p>
                        </>
                      ) : (
                        <p className="pt-1.5 text-xs italic text-[#B7A8C6]">
                          This ornament was placed with a private message that only its sender can view.
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <form onSubmit={handleContribute} className="lg:col-span-6 space-y-3.5">
                  <div>
                    <p className="text-xs font-medium vexa-text-muted mb-2">
                      Pick ornament or gift ({dailyDecRemaining} free left today)
                    </p>
                    <div className="grid grid-cols-7 gap-1.5">
                      {allDecs.slice(0, 14).map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          title={d.name}
                          onClick={() => setSelectedDecId(d.id)}
                          className={`h-9 rounded-lg border text-base transition-colors cursor-pointer ${
                            selectedDecId === d.id
                              ? 'border-[#D9B978] bg-[#D9B978]/20'
                              : 'border-[var(--vexa-border)] bg-[var(--vexa-surface)]'
                          }`}
                          style={{ color: d.color }}
                        >
                          {d.glyph}
                        </button>
                      ))}
                    </div>
                    <p className="mt-1 text-[11px] text-[#D9B978]">{activeDec.name}</p>
                  </div>

                  <textarea
                    rows={3}
                    value={msg}
                    onChange={(e) => setMsg(e.target.value)}
                    placeholder={`Write an optional message for ${selectedTreeArtist.name} (private unless you check public below)…`}
                    className="w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] p-3 text-xs focus:border-[#D9B978] focus:outline-none"
                  />

                  {/* Explicit Privacy Control — Private by default */}
                  <div className="rounded-xl border border-[#B98AE8]/35 bg-[#B98AE8]/8 p-3 space-y-2">
                    <label className="flex items-start gap-2.5 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isPublicNote}
                        onChange={(e) => setIsPublicNote(e.target.checked)}
                        className="mt-0.5 accent-[#D9B978]"
                      />
                      <span>
                        <strong className="text-[var(--vexa-text)]">Make my message public on this tree</strong>
                        <span className="block text-[11px] vexa-text-muted mt-0.5">
                          {isPublicNote
                            ? 'Other fans visiting this tree will be able to read your message after moderation.'
                            : 'Private by default: only you can read your message. Your ornament/gift still shines on the tree.'}
                        </span>
                      </span>
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={contribName}
                      onChange={(e) => setContribName(e.target.value)}
                      placeholder="Display name"
                      className="h-9 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-xs"
                    />
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="City (optional)"
                      className="h-9 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    value={countryLabel}
                    onChange={(e) => setCountryLabel(e.target.value)}
                    placeholder="Country (optional, e.g. India, Thailand)"
                    className="h-9 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-xs"
                  />

                  <div className="flex flex-wrap gap-4 text-[11px] vexa-text-muted">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input type="checkbox" checked={showName} onChange={(e) => setShowName(e.target.checked)} className="accent-[#D9B978]" />
                      Show name if public
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input type="checkbox" checked={showLocation} onChange={(e) => setShowLocation(e.target.checked)} className="accent-[#D9B978]" />
                      Show city/country if public
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="h-10 w-full rounded-xl bg-[#D9B978] text-[#17121F] text-xs font-semibold hover:bg-[#EFD69F] cursor-pointer"
                  >
                    Hang Gift on {selectedTreeArtist.name}’s Tree
                  </button>
                </form>
              </div>
            </div>

            {/* Strictly Privacy-Filtered On-Tree Messages */}
            <div className="vexa-panel rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-2xl font-semibold">
                  {selectedTreeArtist.name}&apos;s Tree Messages ({visibleMessagesForTree.length})
                </h3>
                <span className="text-[11px] vexa-text-muted inline-flex items-center gap-1">
                  <Lock className="h-3 w-3 text-[#B98AE8]" />
                  Private notes are hidden from other fans
                </span>
              </div>
              {myPendingForTree.map((p) => (
                <div key={p.id} className="rounded-xl border border-[#B98AE8]/40 bg-[#B98AE8]/10 p-3.5 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-medium text-[#B98AE8]">Pending Moderation (Your Public Note)</p>
                    <p className="mt-0.5">{p.message}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => withdrawOwnContribution(p.id)}
                    className="text-[#E88DAF] underline cursor-pointer shrink-0"
                  >
                    Withdraw
                  </button>
                </div>
              ))}
              {visibleMessagesForTree.length === 0 ? (
                <p className="text-xs vexa-text-muted py-4">
                  No public messages on this tree yet. Hang a gift above or check public to share your wish on this tree!
                </p>
              ) : (
                <div className="divide-y divide-[var(--vexa-border)]">
                  {visibleMessagesForTree.map((c) => (
                    <div key={c.id} className="py-3 flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-[#D9B978] flex flex-wrap items-center gap-2">
                          <span>
                            {c.showName ? c.contributorName : 'Anonymous Fan'}
                            {c.showLocation && (c.city || c.countryLabel)
                              ? ` — ${[c.city, c.countryLabel].filter(Boolean).join(', ')}`
                              : ''}
                          </span>
                          {!c.isPublic && c.isOwn && (
                            <span className="inline-flex items-center gap-1 rounded bg-[#B98AE8]/18 px-1.5 py-0.5 text-[10px] font-medium text-[#B98AE8]">
                              <Lock className="h-2.5 w-2.5" /> Only visible to you
                            </span>
                          )}
                        </p>
                        <p className="mt-1 text-sm">{c.message || `Hung a ${c.decorationName}.`}</p>
                      </div>
                      {c.isPublic && (
                        <button
                          type="button"
                          onClick={() => pushToast('Reported note for moderator review.', 'neutral')}
                          aria-label="Report message"
                          className="vexa-text-muted hover:text-[#E88DAF] cursor-pointer"
                        >
                          <Flag className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )
      )}

      {/* PREMIUM DECORATION STORE */}
      {tab === 'store' && (
        <div className="space-y-6">
          <div className="vexa-panel rounded-xl p-4 text-xs vexa-text-muted flex items-start gap-2.5">
            <ShieldCheck className="h-4 w-4 text-[#D9B978] shrink-0 mt-0.5" />
            <span>
              Optional cosmetic collections only — sandbox preview enabled (no real payment processed). Premium decorations never grant official award votes or competition advantages.
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {PREMIUM_COLLECTIONS.map((col) => (
              <section key={col.name} className="vexa-panel-gold rounded-2xl p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-3xl font-semibold">{col.name} Collection</h2>
                    <p className="text-xs vexa-text-muted mt-1">{col.tagline}</p>
                  </div>
                  <span className="font-mono text-sm font-semibold text-[#D9B978]">
                    ${col.bundlePrice} set
                  </span>
                </div>
                <div className="space-y-2.5">
                  {col.items.map((item) => {
                    const owned = ownedPremiumIds.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        className="rounded-xl bg-[var(--vexa-surface)] p-3 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-xl" style={{ color: item.color }}>
                            {item.glyph}
                          </span>
                          <div>
                            <p className="text-sm font-semibold">{item.name}</p>
                            <p className="text-[11px] vexa-text-muted">
                              {item.effectLabel} · Reusable · ${item.priceUsd}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={owned}
                          onClick={() => unlockSandboxPremium(item.id, item.name)}
                          className="h-8 rounded-lg bg-[#D9B978] px-3 text-xs font-semibold text-[#17121F] disabled:opacity-45 cursor-pointer"
                        >
                          {owned ? 'Owned' : 'Demo Unlock'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}

      {/* SEPARATE 1-DAY CHRISTMAS TREE CHALLENGE */}
      {tab === 'challenge' && (
        <div className="space-y-8">
          <div className="vexa-panel-gold rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#E88DAF]">Separate One-Day Competition</p>
              <h2 className="mt-1 font-display text-3xl font-semibold">
                The VEXA Christmas Tree Challenge
              </h2>
              <p className="font-display italic text-lg text-[#D9B978]">
                A little tree. A lot of love.
              </p>
              <p className="mt-1 text-xs vexa-text-muted">
                One verified account, one eligible free vote. Zero paid votes, zero subscription boosts, zero premium advantage.
              </p>
            </div>
            <span className="font-mono text-xs text-[#EFD69F] shrink-0">
              {hasSubmittedChallenge ? 'Entry submitted' : '1 entry open'} · {hasVotedChallenge ? 'Vote cast' : '1 vote available'}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 vexa-panel rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-2xl font-semibold">Personal Tree Studio</h3>
                <div className="flex gap-1.5">
                  <button type="button" onClick={chgUndo} aria-label="Undo" className="h-8 w-8 rounded-lg border border-[var(--vexa-border)] flex items-center justify-center cursor-pointer"><Undo2 className="h-3.5 w-3.5" /></button>
                  <button type="button" onClick={chgRedo} aria-label="Redo" className="h-8 w-8 rounded-lg border border-[var(--vexa-border)] flex items-center justify-center cursor-pointer"><Redo2 className="h-3.5 w-3.5" /></button>
                  <button type="button" onClick={chgClear} aria-label="Clear ornaments" className="h-8 w-8 rounded-lg border border-[var(--vexa-border)] flex items-center justify-center cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
              <div className="rounded-xl bg-[#13101B] p-4 border border-[var(--vexa-border)]">
                <TreeVisualSVG
                  themeColor={chgTheme}
                  topper={chgTopper}
                  ornaments={chgOrnaments.map((o) => ({
                    glyph: o.glyph,
                    color: o.color,
                    xPct: o.x,
                    yPct: o.y,
                  }))}
                  onPlaceClick={addChallengeOrnament}
                />
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {DAILY_FREE_DECORATIONS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    title={d.name}
                    onClick={() => setChgActiveDec(d)}
                    className={`h-8 rounded-lg border cursor-pointer ${
                      chgActiveDec.id === d.id ? 'border-[#D9B978] bg-[#D9B978]/20' : 'border-[var(--vexa-border)]'
                    }`}
                    style={{ color: d.color }}
                  >
                    {d.glyph}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSubmitChallenge} className="lg:col-span-6 vexa-panel rounded-2xl p-6 space-y-4">
              <h3 className="font-display text-2xl font-semibold">Dedication &amp; Entry Details</h3>
              <input
                type="text"
                required
                value={chgTitle}
                onChange={(e) => setChgTitle(e.target.value)}
                placeholder="Tree title (e.g. Velvet Twilight Pine)"
                className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={chgArtistId}
                  onChange={(e) => setChgArtistId(e.target.value)}
                  className="h-10 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-2.5 text-xs"
                >
                  {artists.map((a) => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
                <select
                  value={chgCategory}
                  onChange={(e) => setChgCategory(e.target.value as ChallengeTreeEntry['category'])}
                  className="h-10 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-2.5 text-xs"
                >
                  {CHALLENGE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={chgTheme}
                  onChange={(e) => setChgTheme(e.target.value as ChallengeTreeEntry['themeColor'])}
                  className="h-10 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-2.5 text-xs"
                >
                  <option value="evergreen">Evergreen Tree</option>
                  <option value="plum">Midnight Plum Tree</option>
                  <option value="ivory">Winter Ivory Tree</option>
                  <option value="velvet">Velvet Red Tree</option>
                </select>
                <select
                  value={chgTopper}
                  onChange={(e) => setChgTopper(e.target.value as ChallengeTreeEntry['topper'])}
                  className="h-10 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-2.5 text-xs"
                >
                  <option value="★">Golden Star Topper</option>
                  <option value="♛">Royal Crown Topper</option>
                  <option value="❄">Snowflake Topper</option>
                  <option value="✦">Celestial Spark Topper</option>
                </select>
              </div>
              <input
                type="text"
                value={chgDedication}
                onChange={(e) => setChgDedication(e.target.value)}
                placeholder="Plaque: Decorated with love for…"
                className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-xs"
              />
              <button
                type="submit"
                disabled={hasSubmittedChallenge}
                className="h-11 w-full rounded-xl bg-[#D9B978] text-[#17121F] text-xs font-semibold hover:bg-[#EFD69F] disabled:opacity-45 cursor-pointer"
              >
                {hasSubmittedChallenge ? 'Already Submitted' : 'Submit Tree Entry'}
              </button>
            </form>
          </div>

          {/* Competition Gallery */}
          <div className="space-y-4">
            <h3 className="font-display text-3xl font-semibold">Challenge Gallery &amp; Voting</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {challengeEntries.map((entry) => (
                <article key={entry.id} className="vexa-panel rounded-2xl p-5 space-y-3">
                  <div className="rounded-xl bg-[#13101B] p-3">
                    <TreeVisualSVG
                      themeColor={entry.themeColor}
                      topper={entry.topper}
                      ornaments={entry.ornaments.map((o) => ({
                        glyph: o.glyph,
                        color: o.color,
                        xPct: o.x,
                        yPct: o.y,
                      }))}
                    />
                  </div>
                  <p className="text-[11px] text-[#E88DAF] font-medium">{entry.category}</p>
                  <h4 className="font-display text-2xl font-semibold leading-tight">{entry.title}</h4>
                  <p className="text-xs italic text-[#D9B978]">{entry.dedication}</p>
                  <p className="text-[11px] vexa-text-muted">
                    By {entry.creatorName} · Dedicated to {entry.artistName}
                  </p>
                  <button
                    type="button"
                    disabled={hasVotedChallenge}
                    onClick={() => voteChallengeEntry(entry.id)}
                    className="h-9 w-full rounded-lg border border-[#D9B978]/50 text-xs font-semibold text-[#D9B978] hover:bg-[#D9B978] hover:text-[#17121F] disabled:opacity-50 cursor-pointer inline-flex items-center justify-center gap-1.5"
                  >
                    <Heart className="h-3.5 w-3.5" />
                    <span>{entry.votedByMe ? 'Voted' : 'Vote Free'} ({entry.votes})</span>
                  </button>
                </article>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* CONTRIBUTOR GALLERY */}
      {tab === 'gallery' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-3xl font-semibold">Public Wishes Across Artist Trees</h2>
            <select
              value={galleryFilter}
              onChange={(e) => setGalleryFilter(e.target.value)}
              className="h-9 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-xs"
            >
              {galleryCountries.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {approvedGallery.map((c) => (
              <article key={c.id} className="vexa-panel rounded-2xl p-5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#D9B978] font-medium">For {c.artistName}</span>
                  <span style={{ color: c.decorationColor }} className="text-lg">
                    {c.decorationGlyph}
                  </span>
                </div>
                <p className="font-display text-lg leading-relaxed">“{c.message}”</p>
                <p className="text-[11px] vexa-text-muted pt-2 border-t border-[var(--vexa-border)]">
                  {c.showName ? c.contributorName : 'Anonymous Fan'}
                  {c.showLocation && (c.city || c.countryLabel)
                    ? ` — ${[c.city, c.countryLabel].filter(Boolean).join(', ')}`
                    : ''}
                </p>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* CHRISTMAS QUIZ */}
      {tab === 'arcade' && (
        <div className="vexa-panel rounded-2xl p-6 max-w-xl mx-auto space-y-4">
          <p className="text-xs font-medium text-[#E88DAF]">Festive Arcade</p>
          <h2 className="font-display text-3xl font-semibold leading-snug">{curTrivia.q}</h2>
          <div className="space-y-2">
            {curTrivia.options.map((opt, idx) => (
              <button
                key={opt}
                type="button"
                onClick={() => setCtPick(idx)}
                className={`w-full text-left rounded-xl border px-4 py-3 text-sm cursor-pointer ${
                  ctPick === null
                    ? 'border-[var(--vexa-border)] bg-[var(--vexa-surface)] hover:border-[#D9B978]'
                    : idx === curTrivia.correct
                      ? 'border-[#174C3A] bg-[#174C3A]/35 text-[#EFD69F]'
                      : ctPick === idx
                        ? 'border-[#9D3448] bg-[#9D3448]/30'
                        : 'border-[var(--vexa-border)] opacity-60'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
          {ctPick !== null && (
            <div className="pt-3 border-t border-[var(--vexa-border)] flex items-center justify-between gap-3">
              <p className="text-xs vexa-text-muted">{curTrivia.note}</p>
              <button
                type="button"
                onClick={() => {
                  setCtPick(null);
                  setCtIdx((i) => i + 1);
                }}
                className="h-9 rounded-lg bg-[#D9B978] px-4 text-xs font-semibold text-[#17121F] cursor-pointer whitespace-nowrap"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
      <AddArtistModal
        open={showAddArtist}
        onClose={() => setShowAddArtist(false)}
        onAdded={handleAddedArtist}
      />
    </div>
  );
};
