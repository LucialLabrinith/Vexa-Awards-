export type VexaCountry =
  | 'Thailand'
  | 'South Korea'
  | 'China'
  | 'Taiwan'
  | 'Japan'
  | 'Philippines'
  | 'Indonesia';

export type CountryFilter =
  | 'All'
  | 'Thailand'
  | 'South Korea'
  | 'China & Taiwan'
  | 'Japan'
  | 'Philippines'
  | 'Indonesia';

export type DiscoveryTab = 'solo' | 'groups' | 'couples';

export type SortOption = 'votes' | 'rank' | 'needs-photo' | 'az';

export type PageRoute =
  | 'dashboard'
  | 'discover'
  | 'awards'
  | 'vote'
  | 'missions'
  | 'wallet'
  | 'communities'
  | 'letters'
  | 'arcade'
  | 'winter'
  | 'tree'
  | 'purchases'
  | 'leaderboards'
  | 'profile'
  | 'notifications'
  | 'settings'
  | 'admin'
  | 'brand-kit';

export type ThemeMode = 'dark' | 'light';

export interface Artist {
  id: string;
  rank: number;
  name: string;
  country: VexaCountry;
  category: string;
  image_url: string;
  is_couple: boolean;
  is_group?: boolean;
  entry_type?: 'solo' | 'group' | 'couple';
  partners?: [string, string];
  partner_images?: [string, string];
  wiki_query?: string;
  wiki_couple_query?: string;
  partner_wiki_queries?: [string, string];
  free_votes: number;
  paid_votes: number;
  subscriber_votes?: number;
  promo_votes?: number;
  puffs_count: number;
  work_note?: string;
  isFanAdded?: boolean;
  isFeatured?: boolean;
  isApproved?: boolean;
}

export function getArtistEntryType(artist: Pick<Artist, 'is_couple' | 'is_group' | 'entry_type'>): 'solo' | 'group' | 'couple' {
  if (artist.entry_type) return artist.entry_type;
  if (artist.is_couple) return 'couple';
  if (artist.is_group) return 'group';
  return 'solo';
}

export type PhotoTarget = 'primary' | 'partner0' | 'partner1';

export interface WikiCacheEntry {
  url: string;
  source: 'wiki-summary' | 'wiki-search' | 'none';
  updatedAt: number;
}

export interface ToastNotice {
  id: number;
  message: string;
  tone: 'gold' | 'orchid' | 'rose' | 'neutral';
}

export interface UserAccount {
  id: string;
  displayName: string;
  username?: string;
  favoriteArtistId?: string;
  email: string;
  country: VexaCountry | 'Other';
  dateOfBirth: string;
  isMinor: boolean;
  verified: boolean;
  role: 'member' | 'admin';
  isAdmin?: boolean;
  memberSince: string;
  bio: string;
  isSubscriber: boolean;
  subscriberSince?: string;
  subscriberRenewal?: string;
  showBadgesPublic: boolean;
  showLettersPublic: boolean;
  showActivityPublic: boolean;
  badges: string[];
  onboardingDone: boolean;
}

export interface SeasonConfig {
  millionVoteEnabled: boolean;
  millionVoteAwardedArtistId: string | null;
  clashArtistAId: string;
  clashArtistBId: string;
  seasonEndDate: string;
  globalLettersUnlocked: boolean;
}

export interface WalletBalances {
  hearts: number;
  freeTickets: number;
  purchasedTickets: number;
  subscriberAllowance: number;
  promoRewards: number;
  puffs: number;
  xp: number;
}

export type CurrencyKey = keyof WalletBalances;

export interface WalletTransaction {
  id: string;
  currency: CurrencyKey;
  amount: number;
  label: string;
  source: string;
  createdAt: string;
}

export interface VoteRecord {
  id: string;
  artistId: string;
  artistName: string;
  categoryId: string;
  categoryName: string;
  ticketType: 'free' | 'purchased' | 'subscriber' | 'promo' | 'hearts';
  votes: number;
  isSpecialEvent?: boolean;
  createdAt: string;
}

export interface MissionItem {
  id: string;
  title: string;
  description: string;
  rewardHearts: number;
  rewardXp: number;
  rewardTickets?: number;
  progress: number;
  goal: number;
  claimed: boolean;
  kind: 'daily' | 'streak' | 'community' | 'profile';
}

export interface CommunityPost {
  id: string;
  author: string;
  content: string;
  createdAt: string;
  likes: number;
}

export interface Community {
  id: string;
  name: string;
  artistId: string;
  artistName: string;
  country: VexaCountry;
  description: string;
  creatorName: string;
  creatorVerified: boolean;
  memberCount: number;
  joined: boolean;
  accent: 'gold' | 'orchid' | 'rose';
  announcement: string;
  upcomingEvent: string;
  activityPoints: number;
  posts: CommunityPost[];
}

export interface CommunityPackage {
  id: string;
  title: string;
  description: string;
  priceUsd: number;
  maxRecipients: number;
  rewardType: string;
  distributionRule: string;
  expirationLabel: string;
  eligibility: string;
  goalUsd: number;
  raisedUsd: number;
  contributors: number;
}

export type LetterStatus =
  | 'Draft'
  | 'Submitted'
  | 'Pending moderation'
  | 'Under Review'
  | 'Approved'
  | 'Rejected'
  | 'Removed'
  | 'Archived'
  | 'Delivered';

export type LetterTheme = 'cream' | 'orchid' | 'rose' | 'obsidian' | 'christmas' | 'velvet';

export type LetterPrivacy = 'private' | 'anonymous' | 'named';

export interface StarLetter {
  id: string;
  artistId: string;
  artistName: string;
  title: string;
  body: string;
  theme: LetterTheme;
  signature: string;
  privacy: LetterPrivacy;
  status: LetterStatus;
  createdAt: string;
  authorName: string;
  authorId?: string;
  recipientIdImmutable?: boolean;
  isLocked?: boolean;
  stationeryId?: string;
  envelopeId?: string;
  waxSealId?: string;
  city?: string;
  countryLabel?: string;
  showName?: boolean;
  showLocation?: boolean;
  submittedAt?: string;
  withdrawnFromId?: string;
  spamFlag?: boolean;
  reportCount?: number;
  isOwn?: boolean;
  moderationNote?: string;
}

export interface LetterReport {
  id: string;
  letterId: string;
  letterTitle: string;
  artistName: string;
  reason: string;
  reportedBy: string;
  status: 'Open' | 'Reviewed' | 'Dismissed';
  createdAt: string;
}

export interface LetterModerationLog {
  id: string;
  letterId: string;
  letterTitle: string;
  artistName: string;
  action: string;
  reason: string;
  moderator: string;
  createdAt: string;
}

export interface StationeryOption {
  id: string;
  name: string;
  theme: LetterTheme;
  isPremium?: boolean;
  productId?: string;
  description: string;
}

export interface EnvelopeOption {
  id: string;
  name: string;
  color: string;
  border: string;
  accent: string;
}

export interface WaxSealOption {
  id: string;
  name: string;
  glyph: string;
  color: string;
}

export const STATIONERY_CATALOG: StationeryOption[] = [
  { id: 'stat-cream', name: 'Classic Cream Parchment', theme: 'cream', description: 'Always free timeless ivory paper.' },
  { id: 'stat-orchid', name: 'Electric Orchid', theme: 'orchid', description: 'Always free lavender twilight paper.' },
  { id: 'stat-rose', name: 'Rose Quartz', theme: 'rose', description: 'Always free blush linen paper.' },
  { id: 'stat-obsidian', name: 'Obsidian Gold', theme: 'obsidian', description: 'Always free midnight plum paper.' },
  { id: 'stat-christmas', name: 'Winter Ivory Festive', theme: 'christmas', description: 'Always free evergreen & red holiday card.' },
  { id: 'stat-velvet', name: 'Velvet Holiday', theme: 'velvet', description: 'Always free deep velvet gala paper.' },
  {
    id: 'stat-gilded-winter',
    name: 'Gilded Winter Foil',
    theme: 'christmas',
    isPremium: true,
    productId: 'stat-gilded-winter',
    description: 'Optional cosmetic foil finish. Zero delivery priority over free letters.',
  },
];

export const ENVELOPE_CATALOG: EnvelopeOption[] = [
  { id: 'env-champagne', name: 'Champagne Gold', color: '#332619', border: '#D9B978', accent: '#EFD69F' },
  { id: 'env-evergreen', name: 'Evergreen Gala', color: '#143E30', border: '#D9B978', accent: '#EFD69F' },
  { id: 'env-velvet', name: 'Velvet Crimson', color: '#4B1622', border: '#E88DAF', accent: '#F8D7E4' },
  { id: 'env-plum', name: 'Midnight Plum', color: '#241831', border: '#B98AE8', accent: '#DFC4FA' },
  { id: 'env-ivory', name: 'Winter Ivory', color: '#EFE7DC', border: '#B89452', accent: '#6E5221' },
];

export const WAX_SEAL_CATALOG: WaxSealOption[] = [
  { id: 'seal-star', name: 'Gold Star', glyph: '★', color: '#B8893A' },
  { id: 'seal-snow', name: 'Snowflake', glyph: '❄', color: '#5A7B91' },
  { id: 'seal-heart', name: 'Velvet Heart', glyph: '♥', color: '#9D3448' },
  { id: 'seal-orchid', name: 'Orchid Crest', glyph: '✦', color: '#7C4CB4' },
  { id: 'seal-holly', name: 'Evergreen', glyph: '❖', color: '#174C3A' },
];

export type TransactionStatus =
  | 'Initiated'
  | 'Pending'
  | 'Successful'
  | 'Failed'
  | 'Cancelled'
  | 'Refund pending'
  | 'Refunded';

export type PaymentProductCategory =
  | 'christmas-decoration'
  | 'decoration-collection'
  | 'letter-stationery'
  | 'digital-feature';

export interface PaymentProduct {
  id: string;
  name: string;
  category: PaymentProductCategory;
  description: string;
  prices: Record<string, number>;
  reusable: boolean;
  active: boolean;
  itemIds: string[];
  note?: string;
}

export interface PaymentMarket {
  code: string;
  label: string;
  currency: string;
  methods: string[];
  enabled: boolean;
  note: string;
}

export interface PaymentTransaction {
  id: string;
  idempotencyKey: string;
  userId: string;
  userDisplayName: string;
  productId: string;
  productName: string;
  productCategory: PaymentProductCategory;
  itemIds: string[];
  amount: number;
  currency: string;
  marketCode: string;
  paymentMethod: string;
  provider: string;
  providerOrderId: string | null;
  providerPaymentId: string | null;
  providerMode: 'live' | 'test' | 'unconfigured';
  status: TransactionStatus;
  refundStatus: 'None' | 'Refund pending' | 'Refunded';
  refundReason?: string;
  tamperWarning?: string;
  createdAt: string;
  updatedAt: string;
  statusHistory: Array<{ status: TransactionStatus; note: string; at: string }>;
}

export interface PaymentConfigResponse {
  provider: string;
  providerDisplayName: string;
  configured: boolean;
  webhookConfigured: boolean;
  mode: 'live' | 'test' | 'unconfigured';
  publicKeyId: string | null;
  missingCredentials: string[];
  supportedMarkets: PaymentMarket[];
  products: PaymentProduct[];
  letterRevealDate: string;
  notice: string;
  updatedAt: string;
}

export interface PendingPhotoSubmission {
  id: string;
  artistId: string;
  artistName: string;
  target: PhotoTarget;
  dataUrl: string;
  submittedBy: string;
  submittedAt: string;
  status: 'pending' | 'approved' | 'rejected';
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  category: 'rewards' | 'awards' | 'community' | 'letters' | 'events' | 'system';
  createdAt: string;
  read: boolean;
}

export interface AdminLogEntry {
  id: string;
  actor: string;
  action: string;
  target: string;
  createdAt: string;
}

export interface AwardCategory {
  id: string;
  title: string;
  description: string;
  campaignStatus: 'Active' | 'Upcoming' | 'Closed';
  startDate: string;
  endDate: string;
  filter: 'all' | 'actor' | 'actress' | 'couple' | 'group' | 'solo' | 'rising';
  rules: string;
}

export interface TriviaQuestion {
  id: string;
  region: CountryFilter;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface FandomPuzzle {
  id: string;
  type: 'Scrambled Name' | 'Emoji Drama' | 'Title Clue';
  prompt: string;
  hint: string;
  answer: string;
  region: VexaCountry;
}

export type CardRarity = 'Common' | 'Rare' | 'Epic' | 'Legendary';

export interface CollectibleCard {
  id: string;
  title: string;
  artistId?: string;
  setName: string;
  country: VexaCountry | 'All Asia';
  rarity: CardRarity;
  unlockRule: string;
}

export interface GameHistoryEntry {
  id: string;
  game: string;
  scoreLabel: string;
  heartsEarned: number;
  xpEarned: number;
  playedAt: string;
}

export const COUNTRY_FLAGS: Record<VexaCountry, string> = {
  Thailand: '🇹🇭',
  'South Korea': '🇰🇷',
  China: '🇨🇳',
  Taiwan: '🇹🇼',
  Japan: '🇯🇵',
  Philippines: '🇵🇭',
  Indonesia: '🇮🇩',
};

export const COUNTRY_FILTERS: CountryFilter[] = [
  'All',
  'Thailand',
  'South Korea',
  'China & Taiwan',
  'Japan',
  'Philippines',
  'Indonesia',
];

export function getLevelInfo(xp: number): {
  level: number;
  title: string;
  currentXp: number;
  nextXp: number;
  progressPct: number;
} {
  const level = Math.max(1, Math.floor(xp / 150) + 1);
  let title = 'Newcomer';
  if (level >= 50) title = 'Hall of Fame';
  else if (level >= 30) title = 'VEXA Icon';
  else if (level >= 20) title = 'Star Collector';
  else if (level >= 10) title = 'Fandom Regular';
  else if (level >= 5) title = 'Rising Fan';
  const currentXp = xp % 150;
  const nextXp = 150;
  return {
    level,
    title,
    currentXp,
    nextXp,
    progressPct: Math.min(100, Math.round((currentXp / nextXp) * 100)),
  };
}
