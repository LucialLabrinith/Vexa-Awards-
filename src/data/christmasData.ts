import christmasGateImg from '../assets/images/vexa_christmas_gate_1798122117930.jpg';
import winterWonderlandImg from '../assets/images/vexa_winter_wonderland_1798122117153.jpg';

export const CHRISTMAS_MEDIA = {
  christmasGate: christmasGateImg,
  winterWonderland: winterWonderlandImg,
};

export interface DecorationItem {
  id: string;
  name: string;
  glyph: string;
  color: string;
  isPremium?: boolean;
  priceUsd?: number;
  effectLabel?: string;
}

export interface PremiumCollection {
  name: string;
  tagline: string;
  bundlePrice: number;
  items: DecorationItem[];
}

export interface AdventDay {
  day: number;
  displayDate: string;
  unlockDateIso: string;
  label: string;
  hearts: number;
  xp: number;
}

export interface TreeContribution {
  id: string;
  artistId: string;
  artistName: string;
  decorationId: string;
  decorationName: string;
  decorationGlyph: string;
  decorationColor: string;
  xPct: number;
  yPct: number;
  message: string;
  contributorName: string;
  city: string;
  countryLabel: string;
  showName: boolean;
  showLocation: boolean;
  isPublic?: boolean;
  hasSealedLetter?: boolean;
  linkedLetterId?: string;
  status: 'Approved' | 'Pending' | 'Removed';
  isOwn?: boolean;
  createdAt: string;
}

export interface ChallengeOrnament {
  glyph: string;
  color: string;
  x: number;
  y: number;
}

export interface ChallengeTreeEntry {
  id: string;
  title: string;
  artistId: string;
  artistName: string;
  creatorName: string;
  dedication: string;
  category:
    | 'Most Magical Tree'
    | 'Best Fandom Tribute'
    | 'Coziest Winter Glow'
    | 'Golden Gala Pick';
  themeColor: 'evergreen' | 'plum' | 'ivory' | 'velvet';
  topper: '★' | '♛' | '❄' | '✦';
  ornaments: ChallengeOrnament[];
  votes: number;
  votedByMe?: boolean;
  isOwn?: boolean;
}

export const CHALLENGE_CATEGORIES: ChallengeTreeEntry['category'][] = [
  'Most Magical Tree',
  'Best Fandom Tribute',
  'Coziest Winter Glow',
  'Golden Gala Pick',
];

export const DAILY_FREE_DECORATIONS: DecorationItem[] = [
  { id: 'free-star', name: 'Gold Star', glyph: '★', color: '#D9B978' },
  { id: 'free-orb-red', name: 'Crimson Bauble', glyph: '●', color: '#C5304A' },
  { id: 'free-snow', name: 'Snowflake', glyph: '❄', color: '#9BD7F7' },
  { id: 'free-gift', name: 'Mini Gift', glyph: '🎁', color: '#E88DAF' },
  { id: 'free-bell', name: 'Brass Bell', glyph: '🔔', color: '#EFD69F' },
  { id: 'free-spark', name: 'Twilight Spark', glyph: '✦', color: '#B98AE8' },
  { id: 'free-heart', name: 'Velvet Heart', glyph: '♥', color: '#D94A6A' },
  { id: 'free-ribbon', name: 'Silk Ribbon', glyph: '🎀', color: '#E88DAF' },
  { id: 'free-cane', name: 'Candy Cane', glyph: '🍬', color: '#E14B63' },
  { id: 'free-holly', name: 'Holly Crest', glyph: '❖', color: '#2FA374' },
  { id: 'free-diamond', name: 'Ice Diamond', glyph: '◆', color: '#A5E3FA' },
  { id: 'free-moon', name: 'Winter Moon', glyph: '☾', color: '#DFC4FA' },
  { id: 'free-crown', name: 'Tiny Crown', glyph: '♛', color: '#D9B978' },
  { id: 'free-lantern', name: 'Wish Lantern', glyph: '🏮', color: '#F3B664' },
];

export const PREMIUM_COLLECTIONS: PremiumCollection[] = [
  {
    name: 'Crystal',
    tagline: 'Prism light baubles & diamond drops — cosmetic only.',
    bundlePrice: 8,
    items: [
      { id: 'prem-crys-star', name: 'Crystal Star Ornament', glyph: '✧', color: '#DDF6FF', isPremium: true, priceUsd: 2.5, effectLabel: 'Prism glow' },
      { id: 'prem-crys-orb', name: 'Glass Orb Ornament', glyph: '◉', color: '#A8DCFA', isPremium: true, priceUsd: 2, effectLabel: 'Refractive sheen' },
      { id: 'prem-crys-dia', name: 'Diamond Drop Ornament', glyph: '◇', color: '#F2FAFF', isPremium: true, priceUsd: 3, effectLabel: 'Sparkle pulse' },
    ],
  },
  {
    name: 'Royal Purple',
    tagline: 'Midnight plum & electric orchid keepsakes — cosmetic only.',
    bundlePrice: 8,
    items: [
      { id: 'prem-pur-gem', name: 'Amethyst Gem Ornament', glyph: '♦', color: '#B98AE8', isPremium: true, priceUsd: 2.5, effectLabel: 'Orchid aura' },
      { id: 'prem-pur-orb', name: 'Lavender Glass Ornament', glyph: '◎', color: '#DFC4FA', isPremium: true, priceUsd: 2, effectLabel: 'Twilight halo' },
      { id: 'prem-pur-rib', name: 'Orchid Ribbon Ornament', glyph: '🎀', color: '#B98AE8', isPremium: true, priceUsd: 2.5, effectLabel: 'Silk shimmer' },
    ],
  },
  {
    name: 'Velvet',
    tagline: 'Warm gala crimson & antique gold heirlooms — cosmetic only.',
    bundlePrice: 9,
    items: [
      { id: 'prem-vel-orb', name: 'Velvet Bauble Ornament', glyph: '●', color: '#9D3448', isPremium: true, priceUsd: 2.5, effectLabel: 'Matte velvet' },
      { id: 'prem-vel-gift', name: 'Gala Gift Box Ornament', glyph: '🎁', color: '#D9B978', isPremium: true, priceUsd: 3, effectLabel: 'Gold foil edge' },
      { id: 'prem-vel-bell', name: 'Heirloom Bell Ornament', glyph: '🔔', color: '#EFD69F', isPremium: true, priceUsd: 2.5, effectLabel: 'Brass glint' },
    ],
  },
  {
    name: 'Winter Fantasy',
    tagline: 'Aurora orbs & celestial topper crowns — cosmetic only.',
    bundlePrice: 10,
    items: [
      { id: 'prem-wf-snow', name: 'Holo Snowflake Ornament', glyph: '❄', color: '#9CF4FF', isPremium: true, priceUsd: 3, effectLabel: 'Iridescent drift' },
      { id: 'prem-wf-orb', name: 'Aurora Orb Ornament', glyph: '◌', color: '#E88DAF', isPremium: true, priceUsd: 3, effectLabel: 'Aurora tint' },
      { id: 'prem-wf-star', name: 'Solstice Crown Topper', glyph: '♛', color: '#EFD69F', isPremium: true, priceUsd: 3, effectLabel: 'Topper shimmer' },
    ],
  },
];

export const ADVENT_DAYS: AdventDay[] = [
  { day: 1, displayDate: 'Dec 20', unlockDateIso: '2026-12-20', label: '+2 Hearts', hearts: 2, xp: 20 },
  { day: 2, displayDate: 'Dec 21', unlockDateIso: '2026-12-21', label: '+25 XP Spark', hearts: 1, xp: 25 },
  { day: 3, displayDate: 'Dec 22', unlockDateIso: '2026-12-22', label: '+2 Hearts', hearts: 2, xp: 20 },
  { day: 4, displayDate: 'Dec 23', unlockDateIso: '2026-12-23', label: '+30 XP Glow', hearts: 1, xp: 30 },
  { day: 5, displayDate: 'Dec 24', unlockDateIso: '2026-12-24', label: 'Eve +3 Hearts', hearts: 3, xp: 35 },
  { day: 6, displayDate: 'Dec 25', unlockDateIso: '2026-12-25', label: 'Gala +5 Hearts', hearts: 5, xp: 50 },
  { day: 7, displayDate: 'Dec 26', unlockDateIso: '2026-12-26', label: '+2 Hearts', hearts: 2, xp: 25 },
  { day: 8, displayDate: 'Dec 27', unlockDateIso: '2026-12-27', label: '+35 XP Frost', hearts: 1, xp: 35 },
  { day: 9, displayDate: 'Dec 28', unlockDateIso: '2026-12-28', label: '+3 Hearts', hearts: 3, xp: 30 },
  { day: 10, displayDate: 'Dec 29', unlockDateIso: '2026-12-29', label: '+40 XP Crest', hearts: 2, xp: 40 },
  { day: 11, displayDate: 'Dec 30', unlockDateIso: '2026-12-30', label: 'Final +4 Hearts', hearts: 4, xp: 45 },
  { day: 12, displayDate: 'Dec 31', unlockDateIso: '2026-12-31', label: 'Reveal +5 Hearts', hearts: 5, xp: 60 },
];

export const TREE_MILESTONES: Array<{ threshold: number; label: string }> = [
  { threshold: 10, label: 'First Spark Garland' },
  { threshold: 25, label: 'Starlight Canopy' },
  { threshold: 50, label: 'Golden Halo Glow' },
  { threshold: 100, label: 'Grand Winter Showcase' },
];

export const CHRISTMAS_TRIVIA: Array<{
  q: string;
  options: [string, string, string, string];
  correct: number;
  note: string;
}> = [
  {
    q: 'When do sealed letters hung on VEXA 3D Wishing Trees unlock for reading?',
    options: ['December 24', 'December 25', 'December 31', 'January 10'],
    correct: 2,
    note: 'Every ornament shows its sender badge right away, while the letter stays sealed until Dec 31.',
  },
  {
    q: 'How many free daily decorations can each fan place on communal trees?',
    options: ['3', '7', '14', '25'],
    correct: 2,
    note: 'Fans get 14 free daily decorations that refresh every midnight IST.',
  },
  {
    q: 'Do premium cosmetic ornaments grant extra voting power in VEXA 100?',
    options: ['Yes, +2 votes', 'Yes, +5 votes', 'Only on finals', 'Never — zero advantage'],
    correct: 3,
    note: 'Cosmetic decorations are purely celebratory and never influence leaderboard totals.',
  },
  {
    q: 'How many official free votes does a verified member get in the One-Day Tree Challenge?',
    options: ['1 vote', '3 votes', '5 votes', 'Unlimited'],
    correct: 0,
    note: 'Every verified member receives exactly one free challenge vote.',
  },
];

export const INITIAL_TREE_CONTRIBUTIONS: TreeContribution[] = [];

export const INITIAL_CHALLENGE_ENTRIES: ChallengeTreeEntry[] = [];
