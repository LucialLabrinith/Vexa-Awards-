export const CHRISTMAS_MEDIA = {
  christmasGate: '/src/assets/images/vexa_christmas_gate_1798122117930.jpg',
  winterWonderland: '/src/assets/images/vexa_winter_wonderland_1798122117153.jpg',
};

export interface DecorationItem {
  id: string;
  name: string;
  glyph: string;
  color: string;
  collection?: 'Crystal' | 'Royal Purple' | 'Velvet' | 'Winter Fantasy';
  priceUsd?: number;
  reusable?: boolean;
  isPremium?: boolean;
  effectLabel?: string;
}

// Exact 14 Daily Free Basic Decorations (recurs daily in Asia/Kolkata timezone)
export const DAILY_FREE_DECORATIONS: DecorationItem[] = [
  { id: 'dec-red-bauble', name: 'Basic Red Bauble', glyph: '●', color: '#9D3448' },
  { id: 'dec-gold-bauble', name: 'Basic Golden Bauble', glyph: '●', color: '#D9B978' },
  { id: 'dec-snowflake', name: 'Snowflake', glyph: '❄', color: '#E9E3DC' },
  { id: 'dec-ribbon', name: 'Christmas Ribbon', glyph: '⋈', color: '#C4455C' },
  { id: 'dec-star', name: 'Small Star', glyph: '★', color: '#EFD69F' },
  { id: 'dec-bell', name: 'Christmas Bell', glyph: '🔔', color: '#D9B978' },
  { id: 'dec-candy', name: 'Candy Cane', glyph: '🍬', color: '#E88DAF' },
  { id: 'dec-gift', name: 'Small Gift Box', glyph: '🎁', color: '#9D3448' },
  { id: 'dec-heart', name: 'Heart Ornament', glyph: '♥', color: '#E88DAF' },
  { id: 'dec-candle', name: 'Candle', glyph: '🕯', color: '#F5D89B' },
  { id: 'dec-angel', name: 'Simple Angel', glyph: '✦', color: '#F1EAF3' },
  { id: 'dec-teddy', name: 'Mini Teddy Ornament', glyph: '🧸', color: '#C89B6E' },
  { id: 'dec-snowman', name: 'Snowman', glyph: '☃', color: '#E9E3DC' },
  { id: 'dec-letter', name: 'Letter Ornament', glyph: '✉', color: '#D9B978' },
];

export const PREMIUM_COLLECTIONS: Array<{
  name: 'Crystal' | 'Royal Purple' | 'Velvet' | 'Winter Fantasy';
  tagline: string;
  bundlePrice: number;
  items: DecorationItem[];
}> = [
  {
    name: 'Crystal',
    tagline: 'Glass ornaments, diamond stars, and sparkling light strands.',
    bundlePrice: 8,
    items: [
      { id: 'prem-crys-star', name: 'Crystal Star', glyph: '✧', color: '#E9F4FF', collection: 'Crystal', priceUsd: 2.5, reusable: true, isPremium: true, effectLabel: 'Soft prism glow' },
      { id: 'prem-crys-orb', name: 'Glass Orb', glyph: '◈', color: '#CFE8FA', collection: 'Crystal', priceUsd: 2, reusable: true, isPremium: true, effectLabel: 'Refractive sheen' },
      { id: 'prem-crys-dia', name: 'Diamond Drop', glyph: '◆', color: '#F4FBFF', collection: 'Crystal', priceUsd: 3, reusable: true, isPremium: true, effectLabel: 'Sparkle pulse' },
    ],
  },
  {
    name: 'Royal Purple',
    tagline: 'Orchid gemstones, lavender baubles, and glowing stars.',
    bundlePrice: 8,
    items: [
      { id: 'prem-pur-gem', name: 'Amethyst Gem', glyph: '❖', color: '#B98AE8', collection: 'Royal Purple', priceUsd: 2.5, reusable: true, isPremium: true, effectLabel: 'Orchid aura' },
      { id: 'prem-pur-orb', name: 'Lavender Glass', glyph: '◉', color: '#D4B5F4', collection: 'Royal Purple', priceUsd: 2, reusable: true, isPremium: true, effectLabel: 'Warm twilight' },
      { id: 'prem-pur-rib', name: 'Orchid Ribbon', glyph: '⋈', color: '#E88DAF', collection: 'Royal Purple', priceUsd: 2.5, reusable: true, isPremium: true, effectLabel: 'Silk shimmer' },
    ],
  },
  {
    name: 'Velvet',
    tagline: 'Deep red velvet baubles, champagne ribbons, and luxury bells.',
    bundlePrice: 9,
    items: [
      { id: 'prem-vel-orb', name: 'Velvet Bauble', glyph: '●', color: '#9D3448', collection: 'Velvet', priceUsd: 2.5, reusable: true, isPremium: true, effectLabel: 'Velvet matte' },
      { id: 'prem-vel-gift', name: 'Gala Gift Box', glyph: '🎁', color: '#D9B978', collection: 'Velvet', priceUsd: 3, reusable: true, isPremium: true, effectLabel: 'Gold foil edge' },
      { id: 'prem-vel-bell', name: 'Heirloom Bell', glyph: '🔔', color: '#EFD69F', collection: 'Velvet', priceUsd: 2.5, reusable: true, isPremium: true, effectLabel: 'Brass glint' },
    ],
  },
  {
    name: 'Winter Fantasy',
    tagline: 'Holographic snowflakes, iridescent ornaments, and magic lights.',
    bundlePrice: 10,
    items: [
      { id: 'prem-wf-snow', name: 'Holo Snowflake', glyph: '❋', color: '#E9E3DC', collection: 'Winter Fantasy', priceUsd: 3, reusable: true, isPremium: true, effectLabel: 'Iridescent drift' },
      { id: 'prem-wf-orb', name: 'Aurora Orb', glyph: '◎', color: '#B98AE8', collection: 'Winter Fantasy', priceUsd: 3, reusable: true, isPremium: true, effectLabel: 'Aurora tint' },
      { id: 'prem-wf-star', name: 'Solstice Crown', glyph: '♛', color: '#EFD69F', collection: 'Winter Fantasy', priceUsd: 3, reusable: true, isPremium: true, effectLabel: 'Topper shimmer' },
    ],
  },
];

export const TREE_MILESTONES = [
  { threshold: 25, label: 'Festive Tree Lights' },
  { threshold: 50, label: 'Golden Ornament Effect' },
  { threshold: 100, label: 'Animated Snowfall' },
  { threshold: 250, label: 'Special Tree Topper' },
  { threshold: 500, label: 'Community Celebration Frame' },
];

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
  status: 'Pending' | 'Approved' | 'Rejected' | 'Removed';
  isOwn?: boolean;
  createdAt: string;
}

export const INITIAL_TREE_CONTRIBUTIONS: TreeContribution[] = [
  {
    id: 'tc-1',
    artistId: 'couple-3',
    artistName: 'JoongDunk',
    decorationId: 'dec-gold-bauble',
    decorationName: 'Basic Golden Bauble',
    decorationGlyph: '●',
    decorationColor: '#D9B978',
    xPct: 48,
    yPct: 36,
    message: 'Sending you love from India. Have a magical Christmas!',
    contributorName: 'Divya',
    city: 'Mumbai',
    countryLabel: 'India',
    showName: true,
    showLocation: true,
    isPublic: true,
    status: 'Approved',
    createdAt: '2h ago',
  },
  {
    id: 'tc-2',
    artistId: 'couple-3',
    artistName: 'JoongDunk',
    decorationId: 'dec-heart',
    decorationName: 'Heart Ornament',
    decorationGlyph: '♥',
    decorationColor: '#E88DAF',
    xPct: 34,
    yPct: 58,
    message: 'Thank you both for making 2026 brighter every single week.',
    contributorName: 'Ploy',
    city: 'Bangkok',
    countryLabel: 'Thailand',
    showName: true,
    showLocation: true,
    isPublic: true,
    status: 'Approved',
    createdAt: '4h ago',
  },
  {
    id: 'tc-3',
    artistId: 'couple-3',
    artistName: 'JoongDunk',
    decorationId: 'dec-snowflake',
    decorationName: 'Snowflake',
    decorationGlyph: '❄',
    decorationColor: '#E9E3DC',
    xPct: 62,
    yPct: 52,
    message: 'Warmest holiday wishes and endless rest before your next project!',
    contributorName: 'Anonymous Fan',
    city: '',
    countryLabel: 'Philippines',
    showName: false,
    showLocation: true,
    isPublic: true,
    status: 'Approved',
    createdAt: '6h ago',
  },
  {
    id: 'tc-4',
    artistId: 'solo-43',
    artistName: 'Jungkook',
    decorationId: 'dec-star',
    decorationName: 'Small Star',
    decorationGlyph: '★',
    decorationColor: '#EFD69F',
    xPct: 50,
    yPct: 28,
    message: 'May your winter be filled with music, warmth, and peaceful skies.',
    contributorName: 'Mina',
    city: 'Seoul',
    countryLabel: 'South Korea',
    showName: true,
    showLocation: true,
    isPublic: true,
    status: 'Approved',
    createdAt: '1h ago',
  },
  {
    id: 'tc-5',
    artistId: 'couple-2',
    artistName: 'GeminiFourth',
    decorationId: 'dec-red-bauble',
    decorationName: 'Basic Red Bauble',
    decorationGlyph: '●',
    decorationColor: '#9D3448',
    xPct: 44,
    yPct: 46,
    message: 'Cheers to another unforgettable year of laughter and stages!',
    contributorName: 'Mei',
    city: 'Taipei',
    countryLabel: 'Taiwan',
    showName: true,
    showLocation: true,
    isPublic: true,
    status: 'Approved',
    createdAt: '3h ago',
  },
  {
    id: 'tc-6',
    artistId: 'couple-38',
    artistName: 'FreenBecky',
    decorationId: 'dec-ribbon',
    decorationName: 'Christmas Ribbon',
    decorationGlyph: '⋈',
    decorationColor: '#C4455C',
    xPct: 56,
    yPct: 64,
    message: 'Wishing you love and shining adventures in the new year.',
    contributorName: 'Hana',
    city: 'Tokyo',
    countryLabel: 'Japan',
    showName: true,
    showLocation: true,
    isPublic: true,
    status: 'Approved',
    createdAt: '5h ago',
  },
];

export const ADVENT_DAYS = Array.from({ length: 12 }, (_, i) => {
  const day = i + 1;
  const rewards = [
    { label: '+3 Hearts', hearts: 3, xp: 20 },
    { label: '+40 XP', hearts: 0, xp: 40 },
    { label: 'Winter Frame', hearts: 2, xp: 25 },
    { label: '+5 Hearts', hearts: 5, xp: 30 },
    { label: 'Gold Snowflake', hearts: 2, xp: 35 },
    { label: '+50 XP', hearts: 0, xp: 50 },
    { label: '+4 Hearts', hearts: 4, xp: 30 },
    { label: 'Evergreen Crest', hearts: 2, xp: 40 },
    { label: '+5 Hearts', hearts: 5, xp: 30 },
    { label: 'Velvet Ribbon', hearts: 3, xp: 35 },
    { label: '+60 XP', hearts: 0, xp: 60 },
    { label: 'Premiere Star Badge', hearts: 6, xp: 75 },
  ];
  return {
    day,
    ...rewards[i],
    unlocked: day <= 12,
  };
});

export interface ChallengeTreeEntry {
  id: string;
  title: string;
  artistId: string;
  artistName: string;
  creatorName: string;
  category:
    | 'Most Magical Tree'
    | 'Best Luxury Tree'
    | 'Most Creative Tree'
    | 'Best Fandom Theme'
    | 'Winter Wonderland';
  themeColor: 'evergreen' | 'plum' | 'ivory' | 'velvet';
  topper: '★' | '♛' | '❄' | '✦';
  dedication: string;
  ornaments: Array<{ glyph: string; color: string; x: number; y: number; size: number }>;
  votes: number;
  votedByMe?: boolean;
  isOwn?: boolean;
}

export const CHALLENGE_CATEGORIES: ChallengeTreeEntry['category'][] = [
  'Most Magical Tree',
  'Best Luxury Tree',
  'Most Creative Tree',
  'Best Fandom Theme',
  'Winter Wonderland',
];

export const INITIAL_CHALLENGE_ENTRIES: ChallengeTreeEntry[] = [
  {
    id: 'chg-1',
    title: 'Golden Twilight Pine',
    artistId: 'couple-3',
    artistName: 'JoongDunk',
    creatorName: 'Nadia Tan',
    category: 'Best Luxury Tree',
    themeColor: 'evergreen',
    topper: '★',
    dedication: 'Decorated with love for JoongDunk.',
    ornaments: [
      { glyph: '●', color: '#D9B978', x: 46, y: 38, size: 18 },
      { glyph: '●', color: '#9D3448', x: 36, y: 56, size: 18 },
      { glyph: '❄', color: '#E9E3DC', x: 60, y: 52, size: 16 },
      { glyph: '♥', color: '#E88DAF', x: 52, y: 70, size: 18 },
    ],
    votes: 142,
  },
  {
    id: 'chg-2',
    title: 'Midnight Orchid Encore',
    artistId: 'solo-43',
    artistName: 'Jungkook',
    creatorName: 'Mina Park',
    category: 'Best Fandom Theme',
    themeColor: 'plum',
    topper: '♛',
    dedication: 'For every winter song that carried us home.',
    ornaments: [
      { glyph: '✧', color: '#B98AE8', x: 48, y: 34, size: 18 },
      { glyph: '●', color: '#D9B978', x: 38, y: 54, size: 16 },
      { glyph: '★', color: '#EFD69F', x: 60, y: 60, size: 18 },
      { glyph: '❄', color: '#F1EAF3', x: 45, y: 72, size: 18 },
    ],
    votes: 129,
  },
  {
    id: 'chg-3',
    title: 'Frosted Velvet Gala',
    artistId: 'couple-38',
    artistName: 'FreenBecky',
    creatorName: 'June S.',
    category: 'Winter Wonderland',
    themeColor: 'ivory',
    topper: '❄',
    dedication: 'Snowfall and roses for FreenBecky.',
    ornaments: [
      { glyph: '♥', color: '#9D3448', x: 42, y: 42, size: 18 },
      { glyph: '⋈', color: '#E88DAF', x: 58, y: 48, size: 18 },
      { glyph: '●', color: '#D9B978', x: 34, y: 66, size: 18 },
      { glyph: '★', color: '#EFD69F', x: 64, y: 68, size: 16 },
    ],
    votes: 118,
  },
];

export const CHRISTMAS_TRIVIA = [
  {
    q: 'Which holiday tradition inspired the shared VEXA artist trees?',
    options: ['Global fan ornament gifting', 'Auction bidding', 'Solo speedruns', 'Random loot boxes'],
    correct: 0,
    note: 'Shared trees let fans worldwide leave free daily ornaments and moderated holiday wishes.',
  },
  {
    q: 'How many free basic decorations does every member receive daily across the Winter Premiere?',
    options: ['3 items', '7 items', '14 items', 'Unlimited'],
    correct: 2,
    note: '14 free basic decorations refresh daily (default Asia/Kolkata timezone) across all eligible trees.',
  },
  {
    q: 'Do premium Christmas decorations increase official VEXA award votes?',
    options: ['Yes, +5 votes', 'Only on Christmas Day', 'Never — strictly cosmetic', 'Only for VIPs'],
    correct: 2,
    note: 'Seasonal decorations and challenge prizes are always separate from official award voting totals.',
  },
];
