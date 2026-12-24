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
  ticketType: 'free' | 'purchased' | 'subscriber' | 'promo';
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
  | 'Under Review'
  | 'Approved'
  | 'Rejected'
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
  isOwn?: boolean;
  moderationNote?: string;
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
