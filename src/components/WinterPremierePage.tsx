import React, { useEffect, useMemo, useState } from 'react';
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
  Mail,
  X,
} from 'lucide-react';
import { useVexa } from '../context/VexaContext';
import { useChristmas } from '../context/ChristmasContext';
import { subscribeToArtistTreeDecorations, type RemoteTreeDecoration } from '../lib/firebase';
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
} from '../catalog/christmasData';
import {
  COUNTRY_FLAGS,
  ENVELOPE_CATALOG,
  WAX_SEAL_CATALOG,
  type Artist,
  type StarLetter,
} from '../types/vexa';
import { HoloCrest } from './HoloCrest';
import { AddArtistModal } from './AddArtistModal';
import { ArtistTree3D } from './ArtistTree3D';
import { getNomineeColor, type NomineeColorTheme } from '../utils/nomineeColors';

type WinterTab =
  | 'overview'
  | 'trees'
  | 'store'
  | 'challenge'
  | 'gallery'
  | 'arcade';

const FAIRY_LIGHTS = [
  { x: 160, y: 88 }, { x: 142, y: 112 }, { x: 178, y: 114 },
  { x: 126, y: 148 }, { x: 160, y: 156 }, { x: 196, y: 148 },
  { x: 112, y: 190 }, { x: 144, y: 202 }, { x: 180, y: 202 }, { x: 210, y: 190 },
  { x: 96, y: 236 }, { x: 132, y: 248 }, { x: 166, y: 252 }, { x: 200, y: 246 }, { x: 226, y: 234 },
  { x: 82, y: 282 }, { x: 118, y: 296 }, { x: 156, y: 300 }, { x: 194, y: 296 }, { x: 238, y: 282 },
  { x: 74, y: 320 }, { x: 112, y: 332 }, { x: 152, y: 336 }, { x: 192, y: 332 }, { x: 244, y: 320 },
];

const TreeVisualSVG: React.FC<{
  themeColor?: 'evergreen' | 'plum' | 'ivory' | 'velvet';
  accentTheme?: NomineeColorTheme;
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
    hasSealedLetter?: boolean;
  }>;
  selectedOrnamentId?: string | null;
  onOrnamentClick?: (id: string) => void;
  onPlaceClick?: (xPct: number, yPct: number) => void;
  hangingEnvelopes?: Array<{
    id: string;
    title: string;
    envelopeColor: string;
    envelopeBorder: string;
    sealGlyph: string;
    sealColor: string;
    xPct: number;
    yPct: number;
    locked: boolean;
  }>;
  onEnvelopeClick?: (id: string) => void;
}> = ({
  themeColor = 'evergreen',
  accentTheme,
  topper = '★',
  lightsOn = true,
  ornaments,
  selectedOrnamentId,
  onOrnamentClick,
  onPlaceClick,
  hangingEnvelopes = [],
  onEnvelopeClick,
}) => {
  const fills = {
    evergreen: ['#246B50', '#1B5640', '#144230', '#0F3325', '#0B271C'],
    plum: ['#492D5E', '#3A234C', '#2B1A3A', '#20132C', '#180E22'],
    ivory: ['#ECE6DE', '#DCD3C7', '#C9BFAF', '#B5A897', '#A09382'],
    velvet: ['#822638', '#6B1F2E', '#541723', '#41111B', '#310C14'],
  }[themeColor];

  const accent = accentTheme?.primary || '#D9B978';
  const accentLight = accentTheme?.light || '#EFD69F';
  const accentDeep = accentTheme?.deep || '#174C3A';
  const accentRibbon = accentTheme?.ribbon || '#9D3448';
  const gradId = `treeAura-${themeColor}-${accentTheme?.hue ?? 42}`;

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!onPlaceClick) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const yPct = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    onPlaceClick(Math.min(82, Math.max(18, xPct)), Math.min(82, Math.max(16, yPct)));
  };

  return (
    <div
      onClick={handleClick}
      className={`relative mx-auto w-full max-w-[400px] aspect-[4/5] select-none ${
        onPlaceClick ? 'cursor-crosshair' : ''
      }`}
    >
      <svg viewBox="0 0 320 400" className="h-full w-full drop-shadow-2xl">
        <defs>
          <radialGradient id={gradId} cx="50%" cy="46%" r="54%">
            <stop offset="0%" stopColor={accent} stopOpacity="0.44" />
            <stop offset="55%" stopColor={accentDeep} stopOpacity="0.22" />
            <stop offset="100%" stopColor="#120E19" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${gradId}-star`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF5D6" stopOpacity="0.9" />
            <stop offset="45%" stopColor={accentLight} stopOpacity="0.35" />
            <stop offset="100%" stopColor={accent} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${gradId}-trunk`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#3B2415" />
            <stop offset="45%" stopColor="#654026" />
            <stop offset="100%" stopColor="#351F12" />
          </linearGradient>
        </defs>

        {/* Nominee-tinted Aura */}
        <ellipse cx="160" cy="196" rx="150" ry="178" fill={`url(#${gradId})`} />

        {/* Soft Snow Mound Ground */}
        <ellipse cx="160" cy="366" rx="126" ry="22" fill="#E9E3DC" fillOpacity="0.16" />
        <ellipse cx="160" cy="369" rx="98" ry="13" fill="#F1EAF3" fillOpacity="0.2" />

        {/* Layered Wooden Trunk */}
        <rect x="142" y="328" width="36" height="44" rx="5" fill={`url(#${gradId}-trunk)`} />
        <rect x="148" y="330" width="6" height="40" rx="3" fill="#7B5030" fillOpacity="0.35" />

        {/* Lush 5-Tier Scalloped Christmas Fir Tree */}
        {/* Tier 5 (Bottom) */}
        <path
          d="M160,232 C122,276 74,306 34,332 Q58,348 82,334 Q108,352 134,336 Q160,354 186,336 Q212,352 238,334 Q262,348 286,332 C246,306 198,276 160,232 Z"
          fill={fills[4]}
        />
        <path
          d="M34,332 Q58,348 82,334 Q108,352 134,336 Q160,354 186,336 Q212,352 238,334 Q262,348 286,332"
          fill="none"
          stroke={accentLight}
          strokeOpacity="0.35"
          strokeWidth="2.5"
        />

        {/* Tier 4 */}
        <path
          d="M160,180 C126,222 86,254 50,282 Q74,296 98,282 Q128,300 160,286 Q192,300 222,282 Q246,296 270,282 C234,254 194,222 160,180 Z"
          fill={fills[3]}
        />
        <path
          d="M50,282 Q74,296 98,282 Q128,300 160,286 Q192,300 222,282 Q246,296 270,282"
          fill="none"
          stroke={accentLight}
          strokeOpacity="0.3"
          strokeWidth="2"
        />

        {/* Tier 3 */}
        <path
          d="M160,132 C132,172 100,204 68,230 Q92,244 118,230 Q140,246 160,232 Q180,246 202,230 Q228,244 252,230 C220,204 188,172 160,132 Z"
          fill={fills[2]}
        />

        {/* Tier 2 */}
        <path
          d="M160,90 C138,124 112,154 88,178 Q112,192 136,178 Q160,192 184,178 Q208,192 232,178 C208,154 182,124 160,90 Z"
          fill={fills[1]}
        />

        {/* Tier 1 (Top Crown) */}
        <path
          d="M160,52 C144,82 126,108 106,128 Q128,140 160,128 Q192,140 214,128 C194,108 176,82 160,52 Z"
          fill={fills[0]}
        />

        {/* Subtle Snow Dusting Highlights on Boughs */}
        <g fill="#F4EFF8" fillOpacity="0.22">
          <ellipse cx="122" cy="128" rx="14" ry="3" />
          <ellipse cx="198" cy="128" rx="14" ry="3" />
          <ellipse cx="102" cy="179" rx="18" ry="3.5" />
          <ellipse cx="218" cy="179" rx="18" ry="3.5" />
          <ellipse cx="84" cy="230" rx="22" ry="4" />
          <ellipse cx="236" cy="230" rx="22" ry="4" />
          <ellipse cx="66" cy="282" rx="24" ry="4.2" />
          <ellipse cx="254" cy="282" rx="24" ry="4.2" />
        </g>

        {/* Draped Nominee-Colour Garland Ribbons + Gold Beaded Swags */}
        <g fill="none" strokeLinecap="round">
          <path d="M126,118 Q160,142 194,118" stroke={accent} strokeWidth="3.2" strokeOpacity="0.88" />
          <path d="M108,166 Q160,196 212,166" stroke={accentRibbon} strokeWidth="3.6" strokeOpacity="0.85" />
          <path d="M88,216 Q160,254 232,216" stroke={accent} strokeWidth="4" strokeOpacity="0.88" />
          <path d="M70,266 Q160,310 250,266" stroke={accentRibbon} strokeWidth="4.2" strokeOpacity="0.86" />
          <path d="M52,314 Q160,358 268,314" stroke={accent} strokeWidth="4.4" strokeOpacity="0.88" />
          {/* Gold shimmer beads */}
          <path d="M114,158 Q160,186 206,158" stroke="#EFD69F" strokeWidth="1.4" strokeDasharray="2 7" strokeOpacity="0.9" />
          <path d="M84,210 Q160,248 236,210" stroke="#EFD69F" strokeWidth="1.6" strokeDasharray="2 8" strokeOpacity="0.9" />
          <path d="M62,276 Q160,322 258,276" stroke="#EFD69F" strokeWidth="1.8" strokeDasharray="2 9" strokeOpacity="0.9" />
        </g>

        {/* Warm Twinkling Fairy Lights */}
        {lightsOn && (
          <g>
            {FAIRY_LIGHTS.map((pt, i) => (
              <g key={i}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="5.5"
                  fill={i % 3 === 0 ? accentLight : '#FFE8A8'}
                  fillOpacity="0.3"
                />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="2.4"
                  fill={i % 3 === 0 ? accent : '#FFF6D8'}
                />
              </g>
            ))}
          </g>
        )}

        {/* Base Wrapped Gift Boxes tinted with Nominee's Unique Colour */}
        {/* Left Gift */}
        <g transform="translate(80, 336)">
          <rect width="38" height="30" rx="3" fill={accentDeep} stroke={accentLight} strokeWidth="1" />
          <rect x="16" width="6" height="30" fill={accent} />
          <rect y="12" width="38" height="6" fill={accent} />
          <path d="M19,0 C11,-9 5,-2 19,0 C33,-2 27,-9 19,0" fill={accentLight} />
        </g>
        {/* Right Gift */}
        <g transform="translate(204, 332)">
          <rect width="42" height="34" rx="3" fill={accent} fillOpacity="0.92" stroke="#EFD69F" strokeWidth="1" />
          <rect x="18" width="6" height="34" fill="#EFD69F" />
          <rect y="14" width="42" height="6" fill="#EFD69F" />
          <path d="M21,0 C13,-9 6,-2 21,0 C36,-2 29,-9 21,0" fill="#FFF3CC" />
        </g>
        {/* Center Mini Gift */}
        <g transform="translate(148, 344)">
          <rect width="26" height="24" rx="3" fill={accentRibbon} stroke="#EFD69F" strokeWidth="0.9" />
          <rect x="10.5" width="5" height="24" fill="#EFD69F" />
          <rect y="9.5" width="26" height="5" fill="#EFD69F" />
        </g>

        {/* Glowing Tree Topper */}
        <circle cx="160" cy="40" r="28" fill={`url(#${gradId}-star)`} />
        <text
          x="160"
          y="50"
          textAnchor="middle"
          fontSize="38"
          fill="#FFF2C6"
          style={{ filter: `drop-shadow(0 0 10px ${accent})` }}
        >
          {topper}
        </text>
      </svg>

      {/* Placed Fan Ornaments & Gifts (with lock seal badge when a letter is sealed inside) */}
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
            className={`absolute text-2xl leading-none transition-transform hover:scale-125 cursor-pointer rounded-full p-1 ${
              isSelected ? 'ring-2 ring-[#EFD69F] bg-[#17121F]/70' : ''
            }`}
          >
            <span>{orn.glyph}</span>
            {orn.hasSealedLetter && (
              <span
                aria-label="Sealed letter inside"
                className="absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#D9B978] text-[8px] text-[#17121F] shadow"
              >
                🔒
              </span>
            )}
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
      {hangingEnvelopes.map((env, idx) => (
        <button
          key={env.id}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onEnvelopeClick?.(env.id);
          }}
          title={env.locked ? `Locked letter — ${env.title}` : `Open letter — ${env.title}`}
          aria-label={`Letter envelope: ${env.title}`}
          style={{
            left: `${env.xPct}%`,
            top: `${env.yPct}%`,
            ['--env-dur' as string]: `${4.1 + (idx % 4) * 0.55}s`,
            ['--env-delay' as string]: `${(idx % 5) * 0.35}s`,
            backgroundColor: env.envelopeColor,
            borderColor: env.envelopeBorder,
          }}
          className="vexa-hanging-envelope absolute -ml-4 -mt-1 w-8 h-6 rounded-[4px] border shadow-lg flex items-center justify-center cursor-pointer z-20 focus:outline-none focus:ring-2 focus:ring-[#EFD69F]"
        >
          <span
            aria-hidden="true"
            className="absolute -top-2.5 left-1/2 -translate-x-1/2 h-2.5 w-px bg-[#D9B978]/85"
          />
          <span
            className="text-[9px] leading-none rounded-full h-3.5 w-3.5 flex items-center justify-center text-white shadow-inner"
            style={{ backgroundColor: env.sealColor }}
          >
            {env.locked ? '🔒' : env.sealGlyph}
          </span>
        </button>
      ))}
    </div>
  );
};

export const WinterPremierePage: React.FC = () => {
  const {
    artists,
    communities,
    letters,
    isLettersRevealed,
    letterRevealDate,
    letterBonusAwardedArtistId,
    awardMostLettersWinner,
    saveLetter,
    openLetterComposerForArtist,
    treePresetArtistId,
    clearTreePresetArtistId,
    serverOwnedItemIds,
    openCheckout,
    setRoute,
    user,
    pushToast,
    setSelectedArtistId,
  } = useVexa();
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
  const [selectedTreeArtistId, setSelectedTreeArtistId] = useState<string>('');
  const [selectedDecId, setSelectedDecId] = useState<string>(DAILY_FREE_DECORATIONS[0].id);
  const [placedCoords, setPlacedCoords] = useState<{ x: number; y: number }>({ x: 50, y: 48 });
  const [msg, setMsg] = useState('');
  const [letterTitleInItem, setLetterTitleInItem] = useState('');
  const [sealLetterInside, setSealLetterInside] = useState(true);
  const [isPublicNote, setIsPublicNote] = useState(false);
  const [contribName, setContribName] = useState(user?.displayName || '');
  const [city, setCity] = useState('');
  const [countryLabel, setCountryLabel] = useState('');
  const [showName, setShowName] = useState(true);
  const [showLocation, setShowLocation] = useState(true);
  const [giftResult, setGiftResult] = useState<string>('');
  const [inspectedGiftId, setInspectedGiftId] = useState<string | null>(null);
  const [inspectedLetter, setInspectedLetter] = useState<StarLetter | null>(null);
  const [showAddArtist, setShowAddArtist] = useState(false);

  // Personal 1-Day Challenge Studio
  const [chgArtistId, setChgArtistId] = useState('');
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

  const selectedTreeArtist = selectedTreeArtistId
    ? artists.find((a) => a.id === selectedTreeArtistId) || null
    : null;
  const selectedTreeColor = useMemo(
    () => getNomineeColor(selectedTreeArtist?.id || 'neutral'),
    [selectedTreeArtist?.id]
  );

  // Live communal decorations strictly scoped to the selected artist ONLY
  const [remoteTreeDecorations, setRemoteTreeDecorations] = useState<RemoteTreeDecoration[]>([]);
  useEffect(() => {
    if (!selectedTreeArtist?.id) {
      setRemoteTreeDecorations([]);
      return;
    }
    setRemoteTreeDecorations([]);
    return subscribeToArtistTreeDecorations(selectedTreeArtist.id, setRemoteTreeDecorations);
  }, [selectedTreeArtist?.id]);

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

  const combinedOwnedIds = useMemo(
    () => Array.from(new Set([...ownedPremiumIds, ...serverOwnedItemIds])),
    [ownedPremiumIds, serverOwnedItemIds]
  );

  const allDecs = useMemo(
    () => [
      ...DAILY_FREE_DECORATIONS,
      ...PREMIUM_COLLECTIONS.flatMap((c) => c.items.filter((i) => combinedOwnedIds.includes(i.id))),
    ],
    [combinedOwnedIds]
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

  const approvedForTree = useMemo(() => {
    if (!selectedTreeArtist) return [];
    const localItems = treeContributions.filter(
      (c) => c.artistId === selectedTreeArtist.id && c.status === 'Approved'
    );
    const seen = new Set(localItems.map((c) => c.id));
    const remoteItems: TreeContribution[] = remoteTreeDecorations
      .filter((r) => r.artistId === selectedTreeArtist.id && !seen.has(r.id))
      .map((r) => ({
        id: r.id,
        artistId: r.artistId,
        artistName: r.artistName,
        decorationId: r.decorationId,
        decorationName: r.decorationName,
        decorationGlyph: r.decorationGlyph,
        decorationColor: r.decorationColor,
        xPct: r.xPct,
        yPct: r.yPct,
        message: r.isPublic && !r.hasSealedLetter ? r.publicNote : '',
        contributorName: r.contributorName,
        city: '',
        countryLabel: r.locationLabel,
        showName: r.contributorName !== 'Anonymous Fan',
        showLocation: Boolean(r.locationLabel),
        isPublic: r.isPublic,
        hasSealedLetter: r.hasSealedLetter,
        status: 'Approved',
        isOwn: Boolean(user?.id && r.authorId === user.id),
        createdAt: new Date(r.createdAtMs).toLocaleDateString(),
      }));
    return [...localItems, ...remoteItems];
  }, [remoteTreeDecorations, selectedTreeArtist, treeContributions, user?.id]);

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
      selectedTreeArtist
        ? treeContributions.filter(
            (c) => c.artistId === selectedTreeArtist.id && c.isOwn && c.status === 'Pending'
          )
        : [],
    [selectedTreeArtist, treeContributions]
  );

  // Approved public & anonymous-public letters linked permanently to this artist's tree
  const approvedLettersForTree = useMemo(
    () =>
      selectedTreeArtist
        ? letters.filter(
            (l) =>
              l.artistId === selectedTreeArtist.id &&
              (l.status === 'Approved' || l.status === 'Delivered') &&
              l.privacy !== 'private'
          )
        : [],
    [letters, selectedTreeArtist]
  );

  const treeContributors = useMemo(() => {
    const set = new Set<string>();
    for (const c of approvedForTree) {
      if (c.isPublic && c.contributorName) set.add(c.contributorName.trim().toLowerCase());
    }
    for (const l of approvedLettersForTree) {
      if (l.privacy === 'named' && l.authorName) set.add(l.authorName.trim().toLowerCase());
      else set.add(`anon:${l.id}`);
    }
    return set.size;
  }, [approvedForTree, approvedLettersForTree]);

  const treeCountries = useMemo(() => {
    const set = new Set<string>();
    for (const c of approvedForTree) {
      if (c.isPublic && c.showLocation && c.countryLabel) set.add(c.countryLabel.trim().toLowerCase());
    }
    for (const l of approvedLettersForTree) {
      if (l.privacy === 'named' && l.showLocation && l.countryLabel) {
        set.add(l.countryLabel.trim().toLowerCase());
      }
    }
    return set.size;
  }, [approvedForTree, approvedLettersForTree]);

  const hangingEnvelopesForTree = useMemo(() => {
    const slots = [
      { x: 34, y: 40 },
      { x: 66, y: 44 },
      { x: 28, y: 60 },
      { x: 71, y: 62 },
      { x: 46, y: 54 },
      { x: 58, y: 71 },
      { x: 38, y: 74 },
      { x: 52, y: 31 },
    ];
    return approvedLettersForTree.slice(0, 12).map((l, idx) => {
      const slot = slots[idx % slots.length];
      const env = ENVELOPE_CATALOG.find((e) => e.id === l.envelopeId) || ENVELOPE_CATALOG[0];
      const seal = WAX_SEAL_CATALOG.find((s) => s.id === l.waxSealId) || WAX_SEAL_CATALOG[0];
      const locked = !isLettersRevealed;
      return {
        id: l.id,
        title: l.title,
        envelopeColor: env.color,
        envelopeBorder: env.border,
        sealGlyph: seal.glyph,
        sealColor: seal.color,
        xPct: slot.x + (idx >= slots.length ? 4 : 0),
        yPct: slot.y + (idx >= slots.length ? 3 : 0),
        locked,
      };
    });
  }, [approvedLettersForTree, isLettersRevealed, user?.role]);

  const linkedCommunity = selectedTreeArtist
    ? communities.find((c) => c.artistId === selectedTreeArtist.id)
    : undefined;

  const handleOpenTree = (artistId: string) => {
    setSelectedTreeArtistId(artistId);
    setInspectedGiftId(null);
    setInspectedLetter(null);
    markTreeVisited(artistId);
    setTreeStep('decorate');
    setTab('trees');
  };

  React.useEffect(() => {
    if (treePresetArtistId) {
      setSelectedTreeArtistId(treePresetArtistId);
      setInspectedGiftId(null);
      setInspectedLetter(null);
      markTreeVisited(treePresetArtistId);
      setTreeStep('decorate');
      setTab('trees');
      clearTreePresetArtistId();
    }
  }, [clearTreePresetArtistId, markTreeVisited, treePresetArtistId]);

  const handleAddedArtist = (artist: Artist) => {
    setSelectedTreeArtistId(artist.id);
    setInspectedGiftId(null);
    markTreeVisited(artist.id);
    setTreeStep('decorate');
    setTab('trees');
  };

  const handleContribute = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTreeArtist) {
      pushToast('Please choose an artist or couple first.', 'rose');
      setTreeStep('picker');
      return;
    }
    const wantsLetterInside = sealLetterInside && msg.trim().length > 0;
    let linkedLetterId: string | undefined;

    if (wantsLetterInside) {
      const saved = saveLetter({
        artistId: selectedTreeArtist.id,
        artistName: selectedTreeArtist.name,
        title: letterTitleInItem.trim() || `Sealed inside ${activeDec.name}`,
        body: msg.trim(),
        theme: 'christmas',
        signature: showName ? contribName || user?.displayName || 'VEXA Fan' : 'Anonymous Fan',
        privacy: isPublicNote ? (showName ? 'named' : 'anonymous') : 'private',
        status: 'Pending moderation',
        stationeryId: 'stat-cream',
        envelopeId: 'env-evergreen',
        waxSealId: 'seal-star',
        city: showLocation ? city : '',
        countryLabel: showLocation ? countryLabel : '',
        showName,
        showLocation,
      });
      if (!saved.ok) {
        pushToast(saved.error || 'Could not seal letter inside ornament.', 'rose');
        return;
      }
      linkedLetterId = saved.id;
    }

    const ok = submitTreeContribution({
      artistId: selectedTreeArtist.id,
      artistName: selectedTreeArtist.name,
      decorationId: activeDec.id,
      decorationName: activeDec.name,
      decorationGlyph: activeDec.glyph,
      decorationColor: selectedTreeColor.primary || activeDec.color,
      xPct: placedCoords.x,
      yPct: placedCoords.y,
      message: wantsLetterInside ? '' : msg,
      contributorName: contribName,
      city,
      countryLabel,
      showName,
      showLocation,
      isPublic: isPublicNote,
      isPremium: Boolean(activeDec.isPremium),
      hasSealedLetter: wantsLetterInside,
      linkedLetterId,
    });
    if (ok) {
      setMsg('');
      setLetterTitleInItem('');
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
    if (!chgArtistId) {
      pushToast('Please select a nominee to dedicate your tree to.', 'rose');
      return;
    }
    const art = artists.find((a) => a.id === chgArtistId);
    if (!art || !chgTitle.trim()) return;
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
    setChgArtistId('');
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

      {/* +5,000 Bonus Votes Most Sealed Letters Standings */}
      <section className="vexa-panel-gold rounded-2xl p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#EFD69F]">
              <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Most Letters Award · Opens January 2, 2027</span>
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold">
              Artist with the most sealed letters wins +5,000 bonus votes
            </h2>
            <p className="mt-0.5 text-xs vexa-text-muted">
              Every ornament/gift can hold a sealed letter locked until{' '}
              <strong>{new Date(letterRevealDate).toLocaleDateString()}</strong> so no one can read it early.
            </p>
          </div>
          {user?.role === 'admin' && (
            <button
              type="button"
              disabled={Boolean(letterBonusAwardedArtistId)}
              onClick={awardMostLettersWinner}
              className="h-9 rounded-lg border border-[#D9B978]/60 px-3.5 text-xs font-semibold text-[#EFD69F] hover:bg-[#D9B978] hover:text-[#17121F] disabled:opacity-45 cursor-pointer shrink-0"
            >
              {letterBonusAwardedArtistId ? '+5,000 Awarded' : 'Admin: Award +5,000 Votes'}
            </button>
          )}
        </div>
        {letterLeaders.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {letterLeaders.map((row, idx) => {
              const clr = getNomineeColor(row.artist.id);
              return (
                <button
                  key={row.artist.id}
                  type="button"
                  onClick={() => handleOpenTree(row.artist.id)}
                  className="rounded-xl border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:border-[#D9B978]/55 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono text-xs font-semibold text-[#D9B978] w-5 tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span
                      className="h-3 w-3 rounded-full shrink-0 border border-white/30"
                      style={{ backgroundColor: clr.primary }}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-semibold truncate">{row.artist.name}</span>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#EFD69F] tabular-nums shrink-0">
                    {row.count} {row.count === 1 ? 'letter' : 'letters'}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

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
                const todayIso = (() => {
                  try {
                    return new Intl.DateTimeFormat('en-CA', {
                      timeZone: 'Asia/Kolkata',
                      year: 'numeric',
                      month: '2-digit',
                      day: '2-digit',
                    }).format(new Date());
                  } catch {
                    return new Date().toISOString().slice(0, 10);
                  }
                })();
                const isFutureLocked = d.unlockDateIso > todayIso;
                const claimed = adventClaimedDays.includes(d.day);
                return (
                  <button
                    key={d.day}
                    type="button"
                    disabled={claimed || isFutureLocked}
                    onClick={() => claimAdventDay(d.day, d.hearts, d.xp, d.label)}
                    className={`rounded-xl border p-4 text-center transition-colors ${
                      claimed
                        ? 'border-[#174C3A] bg-[#174C3A]/25 text-[#E9E3DC]'
                        : isFutureLocked
                          ? 'border-white/10 bg-[#140F1C]/65 text-white/45 cursor-not-allowed'
                          : 'border-[#D9B978]/45 bg-gradient-to-b from-[#2E1A2A] to-[#1B1325] hover:border-[#EFD69F] cursor-pointer'
                    }`}
                  >
                    <p className="font-mono text-xs text-[#D9B978]">
                      Day {String(d.day).padStart(2, '0')} · {d.displayDate}
                    </p>
                    <p className="mt-2 font-display text-base font-semibold leading-tight">
                      {claimed ? 'Opened ✓' : isFutureLocked ? `🔒 ${d.displayDate}` : d.label}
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
        treeStep === 'picker' || !selectedTreeArtist ? (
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

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
                <label className="relative flex-1 max-w-sm">
                  <span className="sr-only">Search artist trees</span>
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 vexa-text-muted" />
                  <input
                    type="text"
                    value={treeSearch}
                    onChange={(e) => setTreeSearch(e.target.value)}
                    placeholder={`Search all ${artists.length} nominees…`}
                    className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-bg-elevated)] pl-9 pr-3 text-xs focus:border-[#D9B978] focus:outline-none"
                  />
                </label>

                <select
                  aria-label="Jump to any nominee tree"
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) handleOpenTree(e.target.value);
                  }}
                  className="h-10 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-bg-elevated)] px-3 text-xs focus:border-[#D9B978] focus:outline-none"
                >
                  <option value="">Jump to any of {artists.length} nominees…</option>
                  {[...artists]
                    .sort((a, b) => a.name.localeCompare(b.name))
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {COUNTRY_FLAGS[a.country]} {a.name} — {a.country}
                      </option>
                    ))}
                </select>
              </div>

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
                {filteredTreeArtists.map((a) => {
                  const count = treeContributions.filter(
                    (c) => c.artistId === a.id && c.status === 'Approved'
                  ).length;
                  const letterCnt = letters.filter(
                    (l) => l.artistId === a.id && l.status !== 'Draft' && l.status !== 'Removed' && l.status !== 'Rejected'
                  ).length;
                  const isFav = favouriteTreeIds.includes(a.id);
                  const nomColor = getNomineeColor(a.id);
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => handleOpenTree(a.id)}
                      className="vexa-panel rounded-2xl p-3.5 text-left hover:border-[#D9B978]/65 transition-all cursor-pointer flex items-center gap-3.5 group"
                      style={{ borderColor: `${nomColor.primary}44` }}
                    >
                      <div
                        className="h-16 w-14 shrink-0 overflow-hidden rounded-xl border-2 bg-[#1D1528]"
                        style={{ borderColor: `${nomColor.primary}88` }}
                      >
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
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className="h-2.5 w-2.5 rounded-full shrink-0 border border-white/35"
                              style={{ backgroundColor: nomColor.primary }}
                              title="Nominee signature tree colour"
                            />
                            <p className="font-display text-xl font-semibold truncate group-hover:text-[#EFD69F] transition-colors">
                              {a.name}
                            </p>
                          </div>
                          {isFav && <Star className="h-3.5 w-3.5 fill-[#D9B978] text-[#D9B978] shrink-0" />}
                        </div>
                        <p className="text-[11px] vexa-text-muted truncate">
                          {COUNTRY_FLAGS[a.country]} {a.country} · {count} items · {letterCnt} locked
                        </p>
                        <p className="mt-1 text-[10px] font-medium" style={{ color: nomColor.light }}>
                          {a.isFanAdded ? 'Fan-Added · ' : ''}Decorate Tree →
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
                    <p className="text-xs inline-flex items-center gap-1.5" style={{ color: selectedTreeColor.light }}>
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-white/40"
                        style={{ backgroundColor: selectedTreeColor.primary }}
                        aria-hidden="true"
                      />
                      <span>Communal Tree · {selectedTreeArtist.name} Only · Sealed Letters Unlock Jan 2, 2027</span>
                    </p>
                    <h2 className="font-display text-3xl font-semibold leading-tight">
                      {selectedTreeArtist.name}
                    </h2>
                    <p className="text-xs vexa-text-muted">
                      {COUNTRY_FLAGS[selectedTreeArtist.country]} {selectedTreeArtist.country} ·{' '}
                      {approvedForTree.length} ornaments · {approvedLettersForTree.length} sealed letters ·{' '}
                      {treeContributors} fan{treeContributors === 1 ? '' : 's'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openLetterComposerForArtist(selectedTreeArtist.id)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#D9B978] px-3.5 text-xs font-semibold text-[#17121F] hover:bg-[#EFD69F] cursor-pointer"
                  >
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Write a Letter</span>
                  </button>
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

              {/* Live Interactive 3D Rotating Artist Wishing Tree */}
              <div className="py-6 border-b border-[var(--vexa-border)]">
                <ArtistTree3D artist={selectedTreeArtist} />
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
                      accentTheme={selectedTreeColor}
                      lightsOn
                      selectedOrnamentId={inspectedGiftId}
                      onOrnamentClick={(id) => {
                        setInspectedLetter(null);
                        setInspectedGiftId(id);
                      }}
                      hangingEnvelopes={hangingEnvelopesForTree}
                      onEnvelopeClick={(letterId) => {
                        const found = approvedLettersForTree.find((l) => l.id === letterId);
                        if (found) {
                          setInspectedGiftId(null);
                          setInspectedLetter(found);
                        }
                      }}
                      ornaments={[
                        ...approvedForTree.map((c) => ({
                          id: c.id,
                          glyph: c.decorationGlyph,
                          color: c.decorationColor || selectedTreeColor.primary,
                          xPct: c.xPct,
                          yPct: c.yPct,
                          hasSealedLetter: c.hasSealedLetter,
                          label: c.hasSealedLetter
                            ? `${c.decorationName} — sealed letter inside (opens Jan 2)`
                            : c.isPublic || c.isOwn
                              ? `${c.decorationName} — click to view`
                              : `${c.decorationName} (Private item)`,
                        })),
                        {
                          id: 'preview',
                          glyph: activeDec.glyph,
                          color: selectedTreeColor.light,
                          xPct: placedCoords.x,
                          yPct: placedCoords.y,
                          label: 'Your placement preview',
                          isPreview: true,
                        },
                      ]}
                      onPlaceClick={(x, y) => setPlacedCoords({ x, y })}
                    />
                    <p className="mt-2 text-center text-[11px] text-[#C8BCD4]">
                      Click anywhere on {selectedTreeArtist.name}&apos;s tree to place your item · Ornaments with a lock seal hold letters locked until January 2, 2027.
                    </p>
                  </div>

                  {/* Hanging Letter Viewer Modal (STRICTLY locked until January 2, 2027) */}
                  {inspectedLetter && (() => {
                    const locked = !isLettersRevealed;
                    return (
                      <div className="rounded-xl border border-[#B98AE8]/55 bg-[#1B1426] p-4 space-y-2 vexa-page-enter">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-[10px] font-semibold text-[#D9B978]">
                              {locked ? 'Sealed Until January 2, 2027' : `Revealed Letter · To ${inspectedLetter.artistName}`}
                            </p>
                            <p className="text-sm font-semibold text-[#F1EAF3]">{inspectedLetter.title}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setInspectedLetter(null)}
                            aria-label="Close letter preview"
                            className="h-7 w-7 rounded-lg border border-[var(--vexa-border)] flex items-center justify-center text-xs cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        {locked ? (
                          <div className="rounded-lg bg-[#241831] p-3 text-xs text-[#DFC4FA] flex items-start gap-2">
                            <Lock className="h-4 w-4 shrink-0 mt-0.5 text-[#D9B978]" />
                            <span>
                              This envelope stays sealed until{' '}
                              <strong>{new Date(letterRevealDate).toLocaleDateString()}</strong>. Come back on Reveal Day to read it under {selectedTreeArtist.name}&apos;s tree!
                            </span>
                          </div>
                        ) : (
                          <>
                            <p className="text-xs leading-relaxed text-[#E9E3DC] whitespace-pre-line">
                              {inspectedLetter.body}
                            </p>
                            <p className="text-[11px] text-[#B98AE8]">
                              — {inspectedLetter.privacy === 'anonymous' ? 'Anonymous Fan' : inspectedLetter.authorName}
                              {inspectedLetter.privacy === 'named' && inspectedLetter.showLocation && inspectedLetter.countryLabel
                                ? ` · ${inspectedLetter.countryLabel}`
                                : ''}
                            </p>
                          </>
                        )}
                      </div>
                    );
                  })()}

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
                      {!isLettersRevealed ? (
                        <div className="rounded-lg bg-[#241831] p-3 text-xs text-[#DFC4FA] flex items-start gap-2 mt-1.5">
                          <Lock className="h-4 w-4 shrink-0 mt-0.5 text-[#D9B978]" />
                          <span>
                            Sealed inside this {inspectedGift.decorationName} for {selectedTreeArtist.name}. No one can read messages or letters until{' '}
                            <strong>{new Date(letterRevealDate).toLocaleDateString()}</strong>.
                          </span>
                        </div>
                      ) : inspectedGift.hasSealedLetter && inspectedGift.linkedLetterId ? (
                        (() => {
                          const linked = letters.find((l) => l.id === inspectedGift.linkedLetterId);
                          return linked ? (
                            <p className="pt-1.5 text-sm text-[#F1EAF3] whitespace-pre-line">{linked.body}</p>
                          ) : (
                            <p className="pt-1.5 text-xs text-[#B7A8C6]">Gift placed on tree.</p>
                          );
                        })()
                      ) : inspectedGift.isPublic || inspectedGift.isOwn ? (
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
                          This ornament was placed with a sealed private note that only opens on Reveal Day.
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

                  {/* Seal a Letter Inside This Ornament/Gift */}
                  <div className="rounded-xl border border-[#D9B978]/35 bg-[#D9B978]/8 p-3 space-y-2">
                    <label className="flex items-start gap-2.5 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sealLetterInside}
                        onChange={(e) => setSealLetterInside(e.target.checked)}
                        className="mt-0.5 accent-[#D9B978]"
                      />
                      <span>
                        <strong className="text-[#EFD69F]">Seal a letter inside this {activeDec.name}</strong>
                        <span className="block text-[11px] vexa-text-muted mt-0.5">
                          Locked until <strong>January 2, 2027</strong> so no one can read it early. Counts toward the +5,000 bonus votes award!
                        </span>
                      </span>
                    </label>
                    {sealLetterInside && (
                      <input
                        type="text"
                        maxLength={120}
                        value={letterTitleInItem}
                        onChange={(e) => setLetterTitleInItem(e.target.value)}
                        placeholder={`Envelope title (e.g. "For ${selectedTreeArtist.name} in 2027")`}
                        className="h-9 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-bg-elevated)] px-3 text-xs focus:border-[#D9B978] focus:outline-none"
                      />
                    )}
                  </div>

                  <textarea
                    rows={3}
                    value={msg}
                    onChange={(e) => setMsg(e.target.value)}
                    placeholder={
                      sealLetterInside
                        ? `Write your sealed letter inside this ${activeDec.name} (locked until Jan 2, 2027)…`
                        : `Write an optional note for ${selectedTreeArtist.name}…`
                    }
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
                        <strong className="text-[var(--vexa-text)]">Show on Reveal Day (January 2, 2027)</strong>
                        <span className="block text-[11px] vexa-text-muted mt-0.5">
                          {isPublicNote
                            ? 'Stays locked until Jan 2, 2027 — then opens on this tree for everyone.'
                            : 'Private by default: remains sealed inside this item even after Reveal Day.'}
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
                    Decorate {selectedTreeArtist.name}’s Tree
                  </button>
                </form>
              </div>
            </div>

            {/* Communal Decorations Wall — strictly decorations left by fans for THIS artist only */}
            <div className="vexa-panel rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-2xl font-semibold">
                    {selectedTreeArtist.name}&apos;s Communal Tree Decorations ({approvedForTree.length})
                  </h3>
                  <p className="text-[11px] vexa-text-muted mt-0.5">
                    Every ornament and gift placed by fans for {selectedTreeArtist.name} only. Private notes and sealed letters stay locked until January 2, 2027.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[11px] text-[#D9B978]">
                  <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Visible to everyone</span>
                </span>
              </div>
              {approvedForTree.length === 0 ? (
                <p className="text-xs vexa-text-muted py-4">
                  No decorations on {selectedTreeArtist.name}&apos;s communal tree yet. Be the first fan to decorate it above!
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {approvedForTree.map((dec) => (
                    <button
                      key={dec.id}
                      type="button"
                      onClick={() => {
                        setInspectedLetter(null);
                        setInspectedGiftId(dec.id);
                      }}
                      className="rounded-xl border border-[var(--vexa-border)] bg-[var(--vexa-surface)] p-3 text-left flex items-center gap-3 hover:border-[#D9B978]/60 transition-colors cursor-pointer"
                    >
                      <span
                        className="h-10 w-10 rounded-lg border border-white/15 bg-[#17121F] flex items-center justify-center text-xl shrink-0"
                        style={{ color: dec.decorationColor || selectedTreeColor.primary }}
                      >
                        {dec.decorationGlyph}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold truncate">{dec.decorationName}</p>
                        <p className="text-[11px] vexa-text-muted truncate">
                          By {dec.showName ? dec.contributorName : 'Anonymous Fan'}
                          {dec.showLocation && (dec.city || dec.countryLabel)
                            ? ` · ${[dec.city, dec.countryLabel].filter(Boolean).join(', ')}`
                            : ''}
                        </p>
                        {dec.hasSealedLetter && !isLettersRevealed ? (
                          <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-[#EFD69F]">
                            <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                            <span>Sealed letter · Opens Jan 2</span>
                          </p>
                        ) : !dec.isPublic && !dec.isOwn ? (
                          <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-[#B98AE8]">
                            <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                            <span>Private note hidden</span>
                          </p>
                        ) : null}
                      </div>
                    </button>
                  ))}
                </div>
              )}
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
                    <p className="font-medium text-[#B98AE8]">Pending Moderation (Sealed)</p>
                    <p className="mt-0.5 italic text-[#EFD69F]/85">
                      {isLettersRevealed ? p.message : '🔒 Sealed until Reveal Day'}
                    </p>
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
                        <p className="mt-1 text-sm">
                          {!isLettersRevealed
                            ? `🔒 Hung a ${c.decorationName} with a sealed wish · Unlocks on ${new Date(letterRevealDate).toLocaleDateString()}.`
                            : c.message || `Hung a ${c.decorationName}.`}
                        </p>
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
          <div className="vexa-panel rounded-xl p-4 text-xs vexa-text-muted flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 text-[#D9B978] shrink-0 mt-0.5" />
              <span>
                Optional cosmetic collections only — processed through VEXA&apos;s single universal checkout route (Razorpay). Items unlock strictly after verified payment webhook confirmation and never grant award votes or priority advantages.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setRoute('purchases')}
              className="text-xs font-semibold text-[#D9B978] hover:underline cursor-pointer shrink-0"
            >
              My VEXA Purchases →
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {PREMIUM_COLLECTIONS.map((col) => {
              const bundleId = `bundle-${col.name.toLowerCase().replace(/\s+/g, '-')}`;
              const bundleOwned = col.items.every((item) => combinedOwnedIds.includes(item.id));
              return (
                <section key={col.name} className="vexa-panel-gold rounded-2xl p-6 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-3xl font-semibold">{col.name} Collection</h2>
                      <p className="text-xs vexa-text-muted mt-1">{col.tagline}</p>
                    </div>
                    <button
                      type="button"
                      disabled={bundleOwned}
                      onClick={() => openCheckout(bundleId)}
                      className="h-9 rounded-lg bg-[#D9B978] px-3.5 text-xs font-semibold text-[#17121F] hover:bg-[#EFD69F] disabled:opacity-45 cursor-pointer shrink-0"
                    >
                      {bundleOwned ? 'Owned' : `Checkout · $${col.bundlePrice} set`}
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {col.items.map((item) => {
                      const owned = combinedOwnedIds.includes(item.id);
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
                            onClick={() => openCheckout(item.id)}
                            className="h-8 rounded-lg border border-[#D9B978]/55 px-3 text-xs font-semibold text-[#D9B978] hover:bg-[#D9B978] hover:text-[#17121F] disabled:opacity-45 cursor-pointer"
                          >
                            {owned ? 'Owned' : 'Checkout'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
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
                  required
                  onChange={(e) => setChgArtistId(e.target.value)}
                  className="h-10 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-2.5 text-xs"
                >
                  <option value="">Select nominee ({artists.length})…</option>
                  {[...artists]
                    .sort((a, b) => a.name.localeCompare(b.name))
                    .map((a) => (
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
          {!isLettersRevealed ? (
            <div className="vexa-panel-gold rounded-2xl p-8 text-center space-y-2.5">
              <Lock className="mx-auto h-8 w-8 text-[#D9B978]" aria-hidden="true" />
              <h3 className="font-display text-2xl font-semibold text-[#EFD69F]">
                🔒 All Wishes &amp; Letters Are Sealed Until Reveal Day
              </h3>
              <p className="text-xs vexa-text-muted max-w-md mx-auto">
                No fan letters or wishes can be read before{' '}
                <strong>{new Date(letterRevealDate).toLocaleDateString()}</strong>. Come back on Reveal Day to open every gift together!
              </p>
            </div>
          ) : approvedGallery.length === 0 ? (
            <div className="vexa-panel rounded-2xl p-10 text-center text-xs vexa-text-muted">
              No public wishes posted yet.
            </div>
          ) : (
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
          )}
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
