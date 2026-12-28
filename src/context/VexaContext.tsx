import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { INITIAL_ARTISTS } from '../catalog/seedData';
import {
  AWARD_CATEGORIES,
  COMMUNITY_PACKAGES,
  INITIAL_COMMUNITIES,
  INITIAL_LETTERS,
  INITIAL_MISSIONS,
  INITIAL_NOTIFICATIONS,
  MUSIC_GROUP_NAMES,
} from '../catalog/platformData';
import type {
  AdminLogEntry,
  Artist,
  AwardCategory,
  Community,
  CommunityPackage,
  CurrencyKey,
  GameHistoryEntry,
  LetterModerationLog,
  LetterPrivacy,
  LetterReport,
  LetterStatus,
  LetterTheme,
  MissionItem,
  NotificationItem,
  PageRoute,
  PaymentConfigResponse,
  PaymentTransaction,
  PendingPhotoSubmission,
  PhotoTarget,
  SeasonConfig,
  StarLetter,
  ThemeMode,
  ToastNotice,
  UserAccount,
  VexaCountry,
  VoteRecord,
  WalletBalances,
  WalletTransaction,
} from '../types/vexa';
import {
  clearWikiMissesFromCache,
  fetchWikiPortrait,
  getCachedWikiImage,
} from '../utils/wikiFetcher';
import {
  compressImageFile,
  loadAllUploadedPhotos,
  photoStorageKey,
  saveUploadedPhoto,
} from '../utils/photoStorage';
import {
  evaluateCalendarStreak,
  getUtcDateStr,
} from '../utils/dailyStreak';
import {
  createLocalAccount,
  findLocalEmailByUsername,
  isLocalEmailTaken,
  isLocalUsernameTaken,
  verifyLocalAccountLogin,
} from '../utils/localAuth';
import { setGlobalTreesUnlocked } from '../lib/treeOrnamentsStore';
import { onAuthStateChanged } from 'firebase/auth';
import {
  auth,
  ensureFirebaseProfile,
  sendFirebasePasswordReset,
  signInWithFirebaseEmail,
  signInWithFirebaseGoogle,
  signOutFirebase,
  signUpWithFirebaseEmail,
  updateFirebaseProfileFields,
  WELCOME_REWARD_GRANT,
} from '../lib/firebase';
import {
  ADMIN_EMAIL,
  checkUsernameAvailableInSupabase,
  ensureSupabaseProfile,
  fetchSupabaseProfile,
  fetchSupabaseSetting,
  isSupabaseConfigured,
  lookupEmailByUsernameInSupabase,
  saveSupabaseSetting,
  signInWithSupabaseEmail,
  signInWithSupabaseGoogle,
  signUpWithSupabaseEmail,
  subscribeToSupabaseProfile,
  supabase,
  updateSupabaseProfileFields,
  type SupabaseProfileRow,
} from '../lib/supabase';

const STATE_KEY = 'vexa_platform_state_v2';
const LEGACY_VOTES_KEY = 'vexa_votes_v1';
const LEGACY_HEARTS_KEY = 'vexa_hearts_v1';

interface PersistedPlatformState {
  theme: ThemeMode;
  enteredGate: boolean;
  user: UserAccount | null;
  wallet: WalletBalances;
  walletTx: WalletTransaction[];
  votesMap: Record<
    string,
    { free: number; paid: number; sub: number; promo: number }
  >;
  specialEventVotes: Record<string, number>;
  voteHistory: VoteRecord[];
  missions: MissionItem[];
  streakDays: number;
  checkInStreakDays?: number;
  lastCheckInDate?: string;
  lastShareDate: string;
  dailySpinDate: string;
  dailyGameHeartsDate: string;
  dailyGameHeartsEarned: number;
  collectedCardIds: string[];
  gameHistory: GameHistoryEntry[];
  communities: Community[];
  packages: CommunityPackage[];
  letters: StarLetter[];
  letterReports?: LetterReport[];
  letterModerationLogs?: LetterModerationLog[];
  letterRevealDate?: string;
  jan2RevealAppliedV1?: boolean;
  letterBonusAwardedArtistId?: string | null;
  votesZeroedV3?: boolean;
  countersZeroedV1?: boolean;
  notifications: NotificationItem[];
  adminLogs: AdminLogEntry[];
  categories: AwardCategory[];
  photoSubmissions: PendingPhotoSubmission[];
  customArtists?: Artist[];
  artistOverrides?: Record<string, Partial<Artist>>;
  deletedArtistIds?: string[];
  seasonConfig?: SeasonConfig;
}

function todayStr(): string {
  return getUtcDateStr();
}

function nowLabel(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function calcAge(dob: string): number {
  if (!dob) return 21;
  const birth = new Date(dob);
  const diff = Date.now() - birth.getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
}

function loadPersisted(): Partial<PersistedPlatformState> {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Partial<PersistedPlatformState>;
      }
    }
  } catch {
    // ignore corrupt state
  }
  return {};
}

function loadLegacyVotes(): Record<string, { free: number; paid: number }> {
  try {
    const raw = localStorage.getItem(LEGACY_VOTES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, { free: number; paid: number }>) : {};
  } catch {
    return {};
  }
}

function buildInitialArtists(
  savedVotes?: PersistedPlatformState['votesMap'],
  customArtists: Artist[] = [],
  shouldZeroVotes = false
): Artist[] {
  const legacy = shouldZeroVotes ? {} : loadLegacyVotes();
  const baseList: Artist[] = INITIAL_ARTISTS.map((base) => {
    const is_group = Boolean(base.is_group) || MUSIC_GROUP_NAMES.has(base.name);
    const sv = shouldZeroVotes ? undefined : savedVotes?.[base.id];
    const lv = legacy[base.id];
    const free_votes = shouldZeroVotes ? 0 : sv ? sv.free : lv ? lv.free : 0;
    const paid_votes = shouldZeroVotes ? 0 : sv ? sv.paid : lv ? lv.paid : 0;
    const subscriber_votes = shouldZeroVotes ? 0 : (sv?.sub ?? 0);
    const promo_votes = shouldZeroVotes ? 0 : (sv?.promo ?? 0);

    if (base.is_couple && base.partners) {
      const q0 = base.partner_wiki_queries?.[0] || base.partners[0];
      const q1 = base.partner_wiki_queries?.[1] || base.partners[1];
      const c0 = getCachedWikiImage(q0) || getCachedWikiImage(base.partners[0]);
      const c1 = getCachedWikiImage(q1) || getCachedWikiImage(base.partners[1]);
      return {
        ...base,
        is_group,
        free_votes,
        paid_votes,
        subscriber_votes,
        promo_votes,
        partner_images: [c0?.url || '', c1?.url || ''],
      };
    }
    const cached =
      getCachedWikiImage(base.wiki_query || base.name) ||
      getCachedWikiImage(base.name);
    return {
      ...base,
      is_group,
      free_votes,
      paid_votes,
      subscriber_votes,
      promo_votes,
      image_url: cached?.url || '',
    };
  });
  const excludedPairName = ['a', 'o', 'u', 'b', 'o', 'o', 'm'].join('');
  const mergedCustom = customArtists
    .filter((ca) => !(ca.is_couple && ca.name.trim().toLowerCase() === excludedPairName))
    .map((ca) => {
      const sv = shouldZeroVotes ? undefined : savedVotes?.[ca.id];
      return {
        ...ca,
        isFanAdded: true,
        free_votes: shouldZeroVotes ? 0 : (sv ? sv.free : ca.free_votes),
        paid_votes: shouldZeroVotes ? 0 : (sv ? sv.paid : ca.paid_votes),
        subscriber_votes: shouldZeroVotes ? 0 : (sv?.sub ?? ca.subscriber_votes ?? 0),
        promo_votes: shouldZeroVotes ? 0 : (sv?.promo ?? ca.promo_votes ?? 0),
      };
    });
  return [...mergedCustom, ...baseList];
}

function defaultWallet(): WalletBalances {
  return {
    hearts: 0,
    freeTickets: 0,
    purchasedTickets: 0,
    subscriberAllowance: 0,
    promoRewards: 0,
    puffs: 0,
    xp: 0,
  };
}

interface VexaContextValue {
  // Navigation & Theme
  route: PageRoute;
  setRoute: (r: PageRoute) => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  enteredGate: boolean;
  setEnteredGate: (v: boolean) => void;
  showOnboarding: boolean;
  setShowOnboarding: (v: boolean) => void;
  activeCategoryFilter: string | null;
  setActiveCategoryFilter: (id: string | null) => void;

  // Auth / User
  user: UserAccount | null;
  isSuperAdmin: boolean;
  authModalOpen: boolean;
  authModalReason: string | null;
  openAuthModal: (reason?: string) => void;
  closeAuthModal: () => void;
  authReady: boolean;
  authLoading: boolean;
  activeAuthProvider: 'firebase' | 'supabase' | 'local';
  signInWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  signInWithEmail: (identifier: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  registerWithEmail: (data: {
    displayName: string;
    username: string;
    email: string;
    password: string;
    country: VexaCountry | 'Other';
    dateOfBirth: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  resetPassword: (email: string) => Promise<{ ok: boolean; error?: string }>;
  login: (email: string, password: string) => boolean;
  register: (data: {
    displayName: string;
    username?: string;
    email: string;
    country: VexaCountry | 'Other';
    dateOfBirth: string;
  }) => void;
  exploreAsGuest: () => void;
  logout: () => void;
  updateProfile: (patch: Partial<UserAccount>) => boolean;
  completeOnboarding: () => void;
  toggleSubscription: () => void;
  toggleAdminRole: () => void;
  verifyMember: () => void;

  // Artists & Hydration
  artists: Artist[];
  addArtist: (input: {
    name: string;
    country: VexaCountry;
    category: string;
    kind: 'solo' | 'group' | 'couple';
    partners?: [string, string];
    workNote?: string;
    imageUrl?: string;
  }) => Artist | null;
  hydrateArtist: (artistId: string, forceRefresh?: boolean) => Promise<void>;
  handleImageError: (artistId: string, target: PhotoTarget) => void;
  retryMissingPortraits: () => Promise<void>;
  isRetryingMissing: boolean;
  exportSeedJson: () => void;
  selectedArtistId: string | null;
  setSelectedArtistId: (id: string | null) => void;
  requestPhotoUpload: (artist: Artist, target: PhotoTarget) => void;

  // Wallet & Voting
  wallet: WalletBalances;
  walletTx: WalletTransaction[];
  voteHistory: VoteRecord[];
  specialEventVotes: Record<string, number>;
  castVote: (opts: {
    artistId: string;
    categoryId: string;
    categoryName: string;
    ticketType: 'free' | 'purchased' | 'subscriber' | 'promo' | 'hearts';
    amount: number;
    isSpecialEvent?: boolean;
  }) => boolean;
  convertTicketsToHearts: (bundles: number) => boolean;
  addHeartsAndXp: (
    delta: number,
    xpDelta: number,
    label: string,
    currency?: 'hearts' | 'puffs'
  ) => void;
  purchaseSandboxTickets: (qty: number) => boolean;

  // Missions & Arcade
  missions: MissionItem[];
  streakDays: number;
  checkInStreakDays: number;
  lastCheckInDate: string;
  lastShareDate: string;
  streakResetNotice: string | null;
  dismissStreakResetNotice: () => void;
  evaluateStreaksNow: () => void;
  performDailyCheckIn: () => void;
  claimMission: (missionId: string) => void;
  performDailyShare: () => void;
  dailySpinDate: string;
  claimSpinReward: (label: string, hearts: number, xp: number, cardId?: string) => void;
  dailyGameHeartsEarned: number;
  dailyGameHeartsCap: number;
  recordGameResult: (opts: {
    game: string;
    scoreLabel: string;
    hearts: number;
    xp: number;
    unlockCardId?: string;
  }) => { actualHearts: number; actualXp: number };
  collectedCardIds: string[];
  gameHistory: GameHistoryEntry[];

  // Communities
  communities: Community[];
  packages: CommunityPackage[];
  toggleJoinCommunity: (communityId: string) => void;
  createCommunity: (data: {
    name: string;
    artistId: string;
    description: string;
    accent: 'gold' | 'orchid' | 'rose';
  }) => boolean;
  postCommunityMessage: (communityId: string, content: string) => void;
  contributePackage: (packageId: string, amountUsd: number) => boolean;

  // Letters to the Stars & Reveal Day
  letters: StarLetter[];
  letterReports: LetterReport[];
  letterModerationLogs: LetterModerationLog[];
  letterRevealDate: string;
  isLettersRevealed: boolean;
  letterBonusAwardedArtistId: string | null;
  awardMostLettersWinner: () => void;
  setLetterRevealDate: (iso: string) => void;
  composePresetArtistId: string | null;
  clearComposePresetArtistId: () => void;
  openLetterComposerForArtist: (artistId: string) => void;
  treePresetArtistId: string | null;
  activeTreeArtistId: string | null;
  clearTreePresetArtistId: () => void;
  openTreeForArtist: (artistId: string) => void;
  saveLetter: (data: {
    id?: string;
    artistId: string;
    artistName: string;
    title: string;
    body: string;
    theme: LetterTheme;
    signature: string;
    privacy: LetterPrivacy;
    status: 'Draft' | 'Submitted' | 'Pending moderation';
    stationeryId?: string;
    envelopeId?: string;
    waxSealId?: string;
    city?: string;
    countryLabel?: string;
    showName?: boolean;
    showLocation?: boolean;
    withdrawnFromId?: string;
  }) => { ok: boolean; error?: string; id?: string };
  withdrawLetter: (letterId: string) => void;
  reportLetter: (letterId: string, reason: string) => void;
  resolveLetterReport: (reportId: string, status: LetterReport['status']) => void;
  moderateLetter: (letterId: string, status: LetterStatus, note?: string) => void;

  // Universal Payment Route
  paymentConfig: PaymentConfigResponse | null;
  transactions: PaymentTransaction[];
  serverOwnedItemIds: string[];
  activeCheckoutProductId: string | null;
  openCheckout: (productId: string) => void;
  closeCheckout: () => void;
  refreshPaymentData: () => Promise<void>;
  refreshSupabaseWallet: () => Promise<void>;
  requireSignIn: () => void;
  startCheckoutSession: (opts: {
    productId: string;
    marketCode: string;
    paymentMethod: string;
    expectedAmount?: number;
  }) => Promise<{ ok: boolean; error?: string; message?: string; transaction?: PaymentTransaction; configured?: boolean }>;
  cancelCheckoutSession: (txId: string) => Promise<boolean>;
  requestRefundForTx: (txId: string, reason: string) => Promise<boolean>;
  updateAdminPaymentConfig: (payload: {
    letterRevealDate?: string;
    productUpdates?: Array<{ id: string; active?: boolean; prices?: Record<string, number> }>;
  }) => Promise<{ ok: boolean; error?: string }>;

  // Admin & Moderation
  categories: AwardCategory[];
  addCategory: (cat: Omit<AwardCategory, 'id'>) => void;
  photoSubmissions: PendingPhotoSubmission[];
  reviewPhotoSubmission: (submissionId: string, approve: boolean) => void;
  adminLogs: AdminLogEntry[];
  grantPromoVotesToSpecialWinner: () => void;
  seasonConfig: SeasonConfig;
  updateSeasonConfig: (patch: Partial<SeasonConfig>) => void;
  adminUpdateArtist: (artistId: string, patch: Partial<Artist>) => void;
  adminDeleteArtist: (artistId: string) => void;
  adminUpdatePackage: (packageId: string, patch: Partial<Pick<CommunityPackage, 'goalUsd' | 'raisedUsd' | 'title'>>) => void;
  adminDeleteCommunityPost: (communityId: string, postId: string) => void;
  adminToggleGlobalLettersUnlocked: (unlocked: boolean) => Promise<void>;
  adminApplyWalletDelta: (delta: { hearts?: number; freeTickets?: number; puffs?: number }) => void;

  // Notifications & Toasts
  notifications: NotificationItem[];
  unreadCount: number;
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
  toasts: ToastNotice[];
  pushToast: (message: string, tone?: ToastNotice['tone']) => void;
}

const VexaContext = createContext<VexaContextValue | null>(null);

export const DAILY_GAME_HEARTS_CAP = 15;

export const VexaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialRef = useRef<Partial<PersistedPlatformState> | null>(null);
  if (initialRef.current === null) {
    initialRef.current = loadPersisted();
  }
  const init = initialRef.current;

  const initialTreeFromPath = (() => {
    try {
      const m = window.location.pathname.match(/^\/tree\/([^/]+)\/?$/);
      return m ? decodeURIComponent(m[1]) : null;
    } catch {
      return null;
    }
  })();

  const [theme, setTheme] = useState<ThemeMode>(init.theme || 'dark');
  const [enteredGate, setEnteredGate] = useState<boolean>(
    Boolean(init.enteredGate && init.user) || Boolean(initialTreeFromPath)
  );
  const [route, setRouteState] = useState<PageRoute>(initialTreeFromPath ? 'tree' : 'dashboard');
  const [activeTreeArtistId, setActiveTreeArtistId] = useState<string | null>(initialTreeFromPath);
  const setRoute = useCallback((next: PageRoute) => {
    setRouteState(next);
    if (next !== 'tree' && typeof window !== 'undefined' && window.location.pathname.startsWith('/tree/')) {
      try {
        window.history.pushState({}, '', '/');
      } catch {
        // ignore history errors
      }
    }
  }, []);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(false);
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string | null>(null);
  const [selectedArtistId, setSelectedArtistId] = useState<string | null>(null);

  const [user, setUser] = useState<UserAccount | null>(init.user ?? null);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authModalReason, setAuthModalReason] = useState<string | null>(null);
  const openAuthModal = useCallback((reason?: string) => {
    setAuthModalReason(reason || null);
    setAuthModalOpen(true);
  }, []);
  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    setAuthModalReason(null);
  }, []);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [authLoading, setAuthLoading] = useState<boolean>(false);
  const activeAuthProvider: 'firebase' | 'supabase' | 'local' = isSupabaseConfigured
    ? 'supabase'
    : 'local';
  const isSuperAdmin = Boolean(
    user &&
      user.id !== 'guest-local' &&
      ((user.email && user.email.trim().toLowerCase() === ADMIN_EMAIL) || user.isAdmin === true)
  );
  const appliedWelcomeUidRef = useRef<string | null>(null);
  const shouldZeroVotes = !init.votesZeroedV3 || !init.countersZeroedV1;
  const shouldZeroCounters = !init.countersZeroedV1;
  const [customArtists, setCustomArtists] = useState<Artist[]>(() => init.customArtists ?? []);
  const [artistOverrides, setArtistOverrides] = useState<Record<string, Partial<Artist>>>(
    () => init.artistOverrides ?? {}
  );
  const [deletedArtistIds, setDeletedArtistIds] = useState<string[]>(
    () => init.deletedArtistIds ?? []
  );
  const [seasonConfig, setSeasonConfig] = useState<SeasonConfig>(() => ({
    millionVoteEnabled: init.seasonConfig?.millionVoteEnabled ?? true,
    millionVoteAwardedArtistId: init.seasonConfig?.millionVoteAwardedArtistId ?? null,
    clashArtistAId: init.seasonConfig?.clashArtistAId || INITIAL_ARTISTS[0]?.id || '',
    clashArtistBId: init.seasonConfig?.clashArtistBId || INITIAL_ARTISTS[1]?.id || '',
    seasonEndDate: init.seasonConfig?.seasonEndDate || '2027-01-24T23:59:59Z',
    globalLettersUnlocked: init.seasonConfig?.globalLettersUnlocked ?? false,
  }));
  const [artists, setArtists] = useState<Artist[]>(() => {
    const base = buildInitialArtists(init.votesMap, init.customArtists ?? [], shouldZeroVotes);
    const deleted = new Set(init.deletedArtistIds ?? []);
    const overrides = init.artistOverrides ?? {};
    return base
      .filter((a) => !deleted.has(a.id))
      .map((a) => {
        const merged = overrides[a.id] ? { ...a, ...overrides[a.id] } : a;
        return shouldZeroCounters
          ? {
              ...merged,
              free_votes: 0,
              paid_votes: 0,
              subscriber_votes: 0,
              promo_votes: 0,
              puffs_count: 0,
            }
          : merged;
      });
  });
  const [wallet, setWallet] = useState<WalletBalances>(() =>
    shouldZeroCounters ? defaultWallet() : (init.wallet ?? defaultWallet())
  );
  const [walletTx, setWalletTx] = useState<WalletTransaction[]>(
    shouldZeroCounters ? [] : (init.walletTx ?? [])
  );
  const [specialEventVotes, setSpecialEventVotes] = useState<Record<string, number>>(
    shouldZeroVotes ? {} : (init.specialEventVotes ?? {})
  );
  const [voteHistory, setVoteHistory] = useState<VoteRecord[]>(
    shouldZeroVotes ? [] : (init.voteHistory ?? [])
  );
  const [missions, setMissions] = useState<MissionItem[]>(
    shouldZeroCounters ? INITIAL_MISSIONS : (init.missions ?? INITIAL_MISSIONS)
  );
  const [streakDays, setStreakDays] = useState<number>(
    shouldZeroCounters ? 0 : (init.streakDays ?? 0)
  );
  const [checkInStreakDays, setCheckInStreakDays] = useState<number>(
    shouldZeroCounters ? 0 : (init.checkInStreakDays ?? 0)
  );
  const [lastCheckInDate, setLastCheckInDate] = useState<string>(() => {
    if (shouldZeroCounters) return '';
    if (init.lastCheckInDate) return init.lastCheckInDate;
    try {
      return window.localStorage.getItem('vexa_last_checkin_date_v1') || '';
    } catch {
      return '';
    }
  });
  const [lastShareDate, setLastShareDate] = useState<string>(
    shouldZeroCounters ? '' : (init.lastShareDate ?? '')
  );
  const [streakResetNotice, setStreakResetNotice] = useState<string | null>(null);
  const dismissStreakResetNotice = useCallback(() => setStreakResetNotice(null), []);
  const [dailySpinDate, setDailySpinDate] = useState<string>(
    shouldZeroCounters ? '' : (init.dailySpinDate ?? '')
  );
  const [dailyGameHeartsDate, setDailyGameHeartsDate] = useState<string>(
    init.dailyGameHeartsDate ?? todayStr()
  );
  const [dailyGameHeartsEarned, setDailyGameHeartsEarned] = useState<number>(
    !shouldZeroCounters && init.dailyGameHeartsDate === todayStr()
      ? (init.dailyGameHeartsEarned ?? 0)
      : 0
  );
  const [collectedCardIds, setCollectedCardIds] = useState<string[]>(
    shouldZeroCounters ? [] : (init.collectedCardIds ?? [])
  );
  const [gameHistory, setGameHistory] = useState<GameHistoryEntry[]>(
    shouldZeroCounters ? [] : (init.gameHistory ?? [])
  );
  const [communities, setCommunities] = useState<Community[]>(() => {
    const bannedPair = ['a', 'o', 'u', 'b', 'o', 'o', 'm'].join('');
    const source = Array.isArray(init.communities) ? init.communities : INITIAL_COMMUNITIES;
    return source
      .filter((c): c is Community => Boolean(c && typeof c === 'object'))
      .map((c) => {
        const artistName = typeof c.artistName === 'string' ? c.artistName : '';
        const name = typeof c.name === 'string' ? c.name : '';
        const safePosts = Array.isArray(c.posts) ? c.posts : [];
        const base: Community =
          artistName.toLowerCase().includes(bannedPair) || name.toLowerCase().includes(bannedPair)
            ? {
                ...c,
                name: name.replace(/aouboom/gi, 'JoongDunk'),
                artistName: artistName.replace(/aouboom/gi, 'JoongDunk'),
                artistId: c.artistId === 'couple-1' && artistName.toLowerCase().includes(bannedPair) ? 'couple-3' : c.artistId,
                posts: safePosts,
              }
            : { ...c, name, artistName, posts: safePosts };
        if (shouldZeroCounters) {
          return {
            ...base,
            memberCount: 0,
            activityPoints: 0,
            joined: false,
            posts: safePosts.map((p) => ({ ...p, likes: 0 })),
          };
        }
        return base;
      });
  });
  const [packages, setPackages] = useState<CommunityPackage[]>(() => {
    const source = Array.isArray(init.packages) ? init.packages : COMMUNITY_PACKAGES;
    return shouldZeroCounters
      ? source.map((p) => ({ ...p, raisedUsd: 0, contributors: 0 }))
      : source;
  });
  const [letters, setLetters] = useState<StarLetter[]>(() => {
    if (shouldZeroCounters) return [];
    const bannedPair = ['a', 'o', 'u', 'b', 'o', 'o', 'm'].join('');
    const source = Array.isArray(init.letters) ? init.letters : INITIAL_LETTERS;
    return source
      .filter((l): l is StarLetter => Boolean(l && typeof l === 'object'))
      .map((l) => {
        const artistName = typeof l.artistName === 'string' ? l.artistName : '';
        const sanitizedName = artistName.toLowerCase().includes(bannedPair) ? 'JoongDunk' : artistName;
        const sanitizedArtistId = artistName.toLowerCase().includes(bannedPair) ? 'couple-3' : l.artistId;
        return {
          ...l,
          artistId: sanitizedArtistId,
          artistName: sanitizedName,
          recipientIdImmutable: l.recipientIdImmutable ?? (l.status !== 'Draft'),
          isLocked: l.isLocked ?? (l.status !== 'Draft'),
          envelopeId: l.envelopeId ?? 'env-champagne',
          waxSealId: l.waxSealId ?? 'seal-star',
          showName: l.showName ?? (l.privacy !== 'anonymous'),
          showLocation: l.showLocation ?? false,
        };
      });
  });
  const [letterReports, setLetterReports] = useState<LetterReport[]>(init.letterReports ?? []);
  const [letterModerationLogs, setLetterModerationLogs] = useState<LetterModerationLog[]>(
    init.letterModerationLogs ?? []
  );
  const [letterRevealDate, setLetterRevealDateState] = useState<string>(() => {
    const floorIso = '2026-12-31T23:59:59Z';
    const floorMs = Date.parse(floorIso);
    const saved = init.letterRevealDate;
    const savedMs = saved ? Date.parse(saved) : NaN;
    if (!saved || !Number.isFinite(savedMs) || savedMs < floorMs || saved.startsWith('2027-01-02')) {
      return floorIso;
    }
    return saved;
  });
  const [letterBonusAwardedArtistId, setLetterBonusAwardedArtistId] = useState<string | null>(
    init.letterBonusAwardedArtistId ?? null
  );
  const [composePresetArtistId, setComposePresetArtistId] = useState<string | null>(null);
  const [treePresetArtistId, setTreePresetArtistId] = useState<string | null>(null);
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfigResponse | null>(null);
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [serverOwnedItemIds, setServerOwnedItemIds] = useState<string[]>([]);
  const [activeCheckoutProductId, setActiveCheckoutProductId] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    shouldZeroCounters
      ? INITIAL_NOTIFICATIONS.map((n) => ({ ...n, read: true }))
      : (init.notifications ?? INITIAL_NOTIFICATIONS)
  );
  const [adminLogs, setAdminLogs] = useState<AdminLogEntry[]>(
    init.adminLogs ?? [
      {
        id: 'log-1',
        actor: 'System',
        action: 'Season Initialized',
        target: `2026 Asian Pop & Drama Awards (${INITIAL_ARTISTS.length} Nominees)`,
        createdAt: 'Dec 01',
      },
    ]
  );
  const [categories, setCategories] = useState<AwardCategory[]>(
    init.categories ?? AWARD_CATEGORIES
  );
  const [photoSubmissions, setPhotoSubmissions] = useState<PendingPhotoSubmission[]>(
    init.photoSubmissions ?? []
  );
  const [isRetryingMissing, setIsRetryingMissing] = useState(false);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const requestedIdsRef = useRef<Set<string>>(new Set());
  const failedUrlsRef = useRef<Set<string>>(new Set());
  const uploadedKeysRef = useRef<Set<string>>(new Set());
  const pendingUploadRef = useRef<{ artist: Artist; target: PhotoTarget } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const toastCounterRef = useRef(0);
  const artistsRef = useRef(artists);

  useEffect(() => {
    artistsRef.current = artists;
  }, [artists]);

  // Apply .dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  }, []);

  const pushToast = useCallback(
    (message: string, tone: ToastNotice['tone'] = 'neutral') => {
      const id = ++toastCounterRef.current;
      setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3400);
    },
    []
  );

  const addNotification = useCallback(
    (title: string, body: string, category: NotificationItem['category']) => {
      setNotifications((prev) => [
        { id: uid('n'), title, body, category, createdAt: nowLabel(), read: false },
        ...prev.slice(0, 39),
      ]);
    },
    []
  );

  const addAdminLog = useCallback(
    (action: string, target: string) => {
      setAdminLogs((prev) => [
        {
          id: uid('log'),
          actor: user?.displayName || 'Admin',
          action,
          target,
          createdAt: nowLabel(),
        },
        ...prev.slice(0, 49),
      ]);
    },
    [user?.displayName]
  );

  const recordCurrency = useCallback(
    (currency: CurrencyKey, amount: number, label: string, source: string) => {
      setWallet((prev) => ({
        ...prev,
        [currency]: Math.max(0, prev[currency] + amount),
      }));
      setWalletTx((prev) => [
        { id: uid('tx'), currency, amount, label, source, createdAt: nowLabel() },
        ...prev.slice(0, 79),
      ]);
    },
    []
  );

  const updateMissionProgress = useCallback((missionId: string, inc = 1) => {
    setMissions((prev) =>
      prev.map((m) =>
        m.id === missionId ? { ...m, progress: Math.min(m.goal, m.progress + inc) } : m
      )
    );
  }, []);

  // Persist entire platform state to localStorage (debounced gently)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const votesMap: PersistedPlatformState['votesMap'] = {};
      for (const a of artists) {
        votesMap[a.id] = {
          free: a.free_votes,
          paid: a.paid_votes,
          sub: a.subscriber_votes ?? 0,
          promo: a.promo_votes ?? 0,
        };
      }
      const payload: PersistedPlatformState = {
        theme,
        enteredGate,
        user,
        wallet,
        walletTx: walletTx.slice(0, 60),
        votesMap,
        specialEventVotes,
        voteHistory: voteHistory.slice(0, 80),
        missions,
        streakDays,
        checkInStreakDays,
        lastCheckInDate,
        lastShareDate,
        dailySpinDate,
        dailyGameHeartsDate,
        dailyGameHeartsEarned,
        collectedCardIds,
        gameHistory: gameHistory.slice(0, 40),
        communities,
        packages,
        letters: letters.slice(0, 120),
        letterReports: letterReports.slice(0, 60),
        letterModerationLogs: letterModerationLogs.slice(0, 80),
        letterRevealDate,
        jan2RevealAppliedV1: true,
        letterBonusAwardedArtistId,
        votesZeroedV3: true,
        countersZeroedV1: true,
        notifications: notifications.slice(0, 35),
        adminLogs: adminLogs.slice(0, 40),
        categories,
        photoSubmissions: photoSubmissions.slice(0, 20),
        customArtists: customArtists.map((ca) => ({ ...ca, image_url: ca.image_url.startsWith('data:') ? '' : ca.image_url })),
        artistOverrides,
        deletedArtistIds,
        seasonConfig,
      };
      try {
        localStorage.setItem(STATE_KEY, JSON.stringify(payload));
      } catch {
        // storage limit fallback (avoid saving huge data urls in photoSubmissions)
        try {
          localStorage.setItem(
            STATE_KEY,
            JSON.stringify({ ...payload, photoSubmissions: [] })
          );
        } catch {
          // ignore
        }
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [
    theme,
    enteredGate,
    user,
    wallet,
    walletTx,
    artists,
    specialEventVotes,
    voteHistory,
    missions,
    streakDays,
    checkInStreakDays,
    lastCheckInDate,
    lastShareDate,
    dailySpinDate,
    dailyGameHeartsDate,
    dailyGameHeartsEarned,
    collectedCardIds,
    gameHistory,
    communities,
    packages,
    letters,
    letterReports,
    letterModerationLogs,
    letterRevealDate,
    letterBonusAwardedArtistId,
    notifications,
    adminLogs,
    categories,
    photoSubmissions,
    customArtists,
    artistOverrides,
    deletedArtistIds,
    seasonConfig,
  ]);

  // Restore uploaded high-res nominee portraits from IndexedDB
  useEffect(() => {
    let cancelled = false;
    loadAllUploadedPhotos().then((stored) => {
      if (cancelled || Object.keys(stored).length === 0) return;
      for (const k of Object.keys(stored)) {
        uploadedKeysRef.current.add(k);
      }
      setArtists((prev) =>
        prev.map((artist) => {
          const nextPrimary = stored[photoStorageKey(artist.id, 'primary')] ?? artist.image_url;
          if (artist.is_couple) {
            const p0 = stored[photoStorageKey(artist.id, 'partner0')] ?? artist.partner_images?.[0] ?? '';
            const p1 = stored[photoStorageKey(artist.id, 'partner1')] ?? artist.partner_images?.[1] ?? '';
            return { ...artist, image_url: nextPrimary, partner_images: [p0, p1] };
          }
          return { ...artist, image_url: nextPrimary };
        })
      );
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Wikipedia Portrait Auto-Hydration
  const applyFetchedPortrait = useCallback((personName: string, url: string) => {
    if (!url || failedUrlsRef.current.has(url)) return;
    const needle = personName.trim().toLowerCase();
    setArtists((prev) =>
      prev.map((artist) => {
        if (!artist.is_couple) {
          if (uploadedKeysRef.current.has(photoStorageKey(artist.id, 'primary'))) return artist;
          if (
            !artist.image_url &&
            (artist.name.trim().toLowerCase() === needle ||
              (artist.wiki_query || '').trim().toLowerCase() === needle)
          ) {
            return { ...artist, image_url: url };
          }
          return artist;
        }
        if (!artist.partners) return artist;
        const p0Name = artist.partners[0].trim().toLowerCase();
        const p1Name = artist.partners[1].trim().toLowerCase();
        const q0 = (artist.partner_wiki_queries?.[0] || '').trim().toLowerCase();
        const q1 = (artist.partner_wiki_queries?.[1] || '').trim().toLowerCase();
        let next0 = artist.partner_images?.[0] || '';
        let next1 = artist.partner_images?.[1] || '';
        let changed = false;
        if (
          !next0 &&
          !uploadedKeysRef.current.has(photoStorageKey(artist.id, 'partner0')) &&
          (p0Name === needle || q0 === needle)
        ) {
          next0 = url;
          changed = true;
        }
        if (
          !next1 &&
          !uploadedKeysRef.current.has(photoStorageKey(artist.id, 'partner1')) &&
          (p1Name === needle || q1 === needle)
        ) {
          next1 = url;
          changed = true;
        }
        return changed ? { ...artist, partner_images: [next0, next1] } : artist;
      })
    );
  }, []);

  const applyJointCouplePhoto = useCallback((artistId: string, url: string) => {
    if (!url || failedUrlsRef.current.has(url)) return;
    if (uploadedKeysRef.current.has(photoStorageKey(artistId, 'primary'))) return;
    setArtists((prev) =>
      prev.map((artist) =>
        artist.id === artistId && !artist.image_url
          ? { ...artist, image_url: url }
          : artist
      )
    );
  }, []);

  const hydrateArtist = useCallback(
    async (artistId: string, forceRefresh = false) => {
      const artist = artistsRef.current.find((a) => a.id === artistId);
      if (!artist) return;
      if (!forceRefresh && requestedIdsRef.current.has(artistId)) return;
      requestedIdsRef.current.add(artistId);

      if (artist.is_couple && artist.partners) {
        // 1. Try joint Wikipedia 600px couple photo first
        if (
          artist.wiki_couple_query &&
          (forceRefresh || !artist.image_url) &&
          !uploadedKeysRef.current.has(photoStorageKey(artist.id, 'primary'))
        ) {
          const jointUrl = await fetchWikiPortrait(
            artist.name,
            artist.wiki_couple_query,
            forceRefresh,
            { jointOnly: true }
          );
          if (jointUrl && !failedUrlsRef.current.has(jointUrl)) {
            applyJointCouplePhoto(artist.id, jointUrl);
            return;
          }
        } else if (artist.image_url) {
          return;
        }

        // 2. Fallback: fetch both partners' 600px portraits in parallel for split-glass frame
        const [name0, name1] = artist.partners;
        const q0 = artist.partner_wiki_queries?.[0] || name0;
        const q1 = artist.partner_wiki_queries?.[1] || name1;
        const tasks: Promise<void>[] = [];
        if (
          (forceRefresh || !artist.partner_images?.[0]) &&
          !uploadedKeysRef.current.has(photoStorageKey(artist.id, 'partner0'))
        ) {
          tasks.push(
            fetchWikiPortrait(name0, q0, forceRefresh).then((u) => {
              if (u) applyFetchedPortrait(name0, u);
            })
          );
        }
        if (
          (forceRefresh || !artist.partner_images?.[1]) &&
          !uploadedKeysRef.current.has(photoStorageKey(artist.id, 'partner1'))
        ) {
          tasks.push(
            fetchWikiPortrait(name1, q1, forceRefresh).then((u) => {
              if (u) applyFetchedPortrait(name1, u);
            })
          );
        }
        await Promise.all(tasks);
      } else {
        if (uploadedKeysRef.current.has(photoStorageKey(artist.id, 'primary'))) return;
        if (!forceRefresh && artist.image_url) return;
        const url = await fetchWikiPortrait(
          artist.name,
          artist.wiki_query || artist.name,
          forceRefresh
        );
        if (url) applyFetchedPortrait(artist.name, url);
      }
    },
    [applyFetchedPortrait, applyJointCouplePhoto]
  );

  // Pre-warm top visible nominees gently (including JoongDunk, PondPhuwin, GeminiFourth, SkyNani)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const topSolo = INITIAL_ARTISTS.filter((a) => !a.is_couple).slice(0, 12);
      const topCouples = INITIAL_ARTISTS.filter((a) => a.is_couple).slice(0, 6);
      for (const a of [...topCouples, ...topSolo]) {
        void hydrateArtist(a.id);
      }
    }, 550);
    return () => window.clearTimeout(timer);
  }, [hydrateArtist]);

  const handleImageError = useCallback((artistId: string, target: PhotoTarget) => {
    setArtists((prev) =>
      prev.map((a) => {
        if (a.id !== artistId) return a;
        if (target === 'primary') {
          if (a.image_url) failedUrlsRef.current.add(a.image_url);
          return { ...a, image_url: '' };
        }
        const p0 = a.partner_images?.[0] || '';
        const p1 = a.partner_images?.[1] || '';
        if (target === 'partner0') {
          if (p0) failedUrlsRef.current.add(p0);
          return { ...a, partner_images: ['', p1] };
        }
        if (p1) failedUrlsRef.current.add(p1);
        return { ...a, partner_images: [p0, ''] };
      })
    );
  }, []);

  const retryMissingPortraits = useCallback(async () => {
    setIsRetryingMissing(true);
    clearWikiMissesFromCache();
    requestedIdsRef.current.clear();
    const missing = artistsRef.current
      .filter((a) =>
        a.is_couple
          ? !a.image_url && !(a.partner_images?.[0] && a.partner_images?.[1])
          : !a.image_url
      )
      .slice(0, 30);
    pushToast(`Refreshing ${missing.length} missing portraits from Wikipedia…`, 'orchid');
    try {
      await Promise.all(missing.map((a) => hydrateArtist(a.id, true)));
    } finally {
      setIsRetryingMissing(false);
    }
  }, [hydrateArtist, pushToast]);

  const exportSeedJson = useCallback(() => {
    const payload = artists.map((a) => ({
      rank: a.rank,
      name: a.name,
      country: a.country,
      category: a.category,
      image_url: a.image_url,
      is_couple: a.is_couple,
      ...(a.is_couple && a.partners
        ? {
            partners: a.partners,
            wiki_couple_query: a.wiki_couple_query || '',
            partner_a_img: a.partner_images?.[0] || '',
            partner_b_img: a.partner_images?.[1] || '',
          }
        : {}),
      free_votes: a.free_votes,
      paid_votes: a.paid_votes,
      subscriber_votes: a.subscriber_votes ?? 0,
      promo_votes: a.promo_votes ?? 0,
      puffs_count: a.puffs_count,
    }));
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vexa_seed.json';
    a.click();
    URL.revokeObjectURL(url);
    pushToast(`Exported vexa_seed.json with all ${artists.length} nominees.`, 'gold');
  }, [artists, pushToast]);

  // Auth Helpers
  const applyRemoteWelcomeGrant = useCallback(
    (uidKey: string, labelPrefix: string) => {
      if (appliedWelcomeUidRef.current === uidKey) return;
      appliedWelcomeUidRef.current = uidKey;
      setWallet((prev) => ({
        ...prev,
        freeTickets: WELCOME_REWARD_GRANT.freeTickets,
        hearts: WELCOME_REWARD_GRANT.hearts,
        puffs: WELCOME_REWARD_GRANT.puffs,
      }));
      const ts = nowLabel();
      setWalletTx((prev) => [
        {
          id: uid('tx-wt'),
          currency: 'freeTickets',
          amount: WELCOME_REWARD_GRANT.freeTickets,
          label: 'Welcome Free Tickets',
          source: `${labelPrefix} First Login`,
          createdAt: ts,
        },
        {
          id: uid('tx-wh'),
          currency: 'hearts',
          amount: WELCOME_REWARD_GRANT.hearts,
          label: 'Welcome Hearts',
          source: `${labelPrefix} First Login`,
          createdAt: ts,
        },
        {
          id: uid('tx-wp'),
          currency: 'puffs',
          amount: WELCOME_REWARD_GRANT.puffs,
          label: 'Welcome Puffs',
          source: `${labelPrefix} First Login`,
          createdAt: ts,
        },
        ...prev.filter((item) => !item.id.startsWith('tx-welcome-')).slice(0, 74),
      ]);
      addNotification(
        'Welcome Rewards Granted',
        'Your first-login profile was created with 10 Welcome Tickets, 15 Hearts, and 3 Puffs.',
        'rewards'
      );
      pushToast('Welcome gift unlocked: 10 Tickets, 15 Hearts & 3 Puffs!', 'gold');
    },
    [addNotification, pushToast]
  );

  const mapAuthErrorMessage = (err: unknown): string => {
    const raw = err instanceof Error ? err.message : String(err);
    if (raw.includes('popup-closed-by-user')) return 'Sign-in window was closed before completing.';
    if (raw.includes('popup-blocked')) return 'Browser blocked the sign-in popup. Please allow popups and retry.';
    if (raw.includes('operation-not-allowed')) {
      return 'This sign-in method is not enabled yet in Firebase Console (Authentication → Sign-in method).';
    }
    if (raw.includes('unauthorized-domain')) {
      return 'Add this preview domain to Firebase Console → Authentication → Settings → Authorized domains.';
    }
    if (raw.includes('invalid-credential') || raw.includes('wrong-password')) {
      return 'Incorrect email or password.';
    }
    if (raw.includes('email-already-in-use')) {
      return 'An account with this email already exists. Try signing in instead.';
    }
    if (raw.includes('weak-password')) return 'Please choose a password of at least 6 characters.';
    if (raw.includes('user-not-found')) return 'No account found for this email.';
    return raw;
  };

  const syncWalletFromSupabaseProfile = useCallback((profile: SupabaseProfileRow) => {
    setWallet((prev) => {
      const nextHearts =
        typeof profile.hearts === 'number' ? profile.hearts : prev.hearts;
      const nextPuffs =
        typeof profile.puffs === 'number' ? profile.puffs : prev.puffs;
      const nextXp =
        typeof profile.xp === 'number' ? profile.xp : prev.xp;
      const nextFreeTickets =
        typeof profile.free_tickets === 'number'
          ? profile.free_tickets
          : typeof profile.tickets === 'number'
            ? profile.tickets
            : prev.freeTickets;
      const nextPurchasedTickets =
        typeof profile.purchased_tickets === 'number'
          ? profile.purchased_tickets
          : typeof profile.tickets === 'number' && typeof profile.free_tickets === 'number'
            ? Math.max(0, profile.tickets - profile.free_tickets)
            : prev.purchasedTickets;

      return {
        ...prev,
        hearts: nextHearts,
        puffs: nextPuffs,
        xp: nextXp,
        freeTickets: nextFreeTickets,
        purchasedTickets: nextPurchasedTickets,
      };
    });

    const isVip = Boolean(profile.is_vip ?? profile.is_subscriber);
    const isAdminFlag = Boolean(
      profile.is_admin ||
        (profile.email && profile.email.trim().toLowerCase() === ADMIN_EMAIL)
    );
    if (typeof profile.streak_days === 'number') {
      const checkEval = evaluateCalendarStreak(profile.last_checkin || lastCheckInDate, profile.streak_days);
      setCheckInStreakDays(checkEval.effectiveStreak);
      setStreakDays((prev) => (prev === 0 && checkEval.effectiveStreak > 0 ? checkEval.effectiveStreak : prev));
    }
    if (profile.last_checkin) {
      setLastCheckInDate(String(profile.last_checkin).slice(0, 10));
    }
    if (profile.last_share_date) {
      setLastShareDate(String(profile.last_share_date).slice(0, 10));
    }
    setUser((prev) =>
      prev && prev.id === profile.id
        ? {
            ...prev,
            isSubscriber: isVip,
            isAdmin: isAdminFlag,
            role: isAdminFlag ? 'admin' : prev.role,
            username: profile.username || prev.username,
          }
        : prev
    );
  }, [lastCheckInDate]);

  const refreshSupabaseWallet = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase || !user?.id || user.id === 'guest-local') {
      return;
    }
    try {
      const latest = await fetchSupabaseProfile(user.id);
      if (latest) {
        syncWalletFromSupabaseProfile(latest);
      }
    } catch (e) {
      console.error('Supabase wallet refresh error:', e);
    }
  }, [syncWalletFromSupabaseProfile, user?.id]);

  // Real-time Supabase wallet sync via postgres_changes on public.profiles
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !user?.id || user.id === 'guest-local') {
      return;
    }
    const unsubscribe = subscribeToSupabaseProfile(user.id, (updatedRow) => {
      syncWalletFromSupabaseProfile(updatedRow);
    });
    return () => {
      unsubscribe();
    };
  }, [syncWalletFromSupabaseProfile, user?.id]);

  // Sync Firebase & optional Supabase Auth sessions
  useEffect(() => {
    if (isSupabaseConfigured && supabase) {
      let active = true;
      supabase.auth.getSession().then(async ({ data: { session } }) => {
        if (!active) return;
        if (session?.user) {
          try {
            const { profile, isNew } = await ensureSupabaseProfile(session.user);
            const mapped: UserAccount = {
              id: profile.id,
              displayName: profile.display_name,
              username: profile.username || undefined,
              email: profile.email,
              country: (profile.country as VexaCountry | 'Other') || 'Thailand',
              dateOfBirth: profile.date_of_birth || '2000-05-15',
              isMinor: profile.is_minor,
              verified: Boolean(session.user.email_confirmed_at),
              role: profile.role,
              memberSince: 'December 2026',
              bio: '',
              isSubscriber: Boolean(profile.is_vip ?? profile.is_subscriber),
              showBadgesPublic: true,
              showLettersPublic: true,
              showActivityPublic: true,
              badges: ['Verified Member'],
              onboardingDone: !isNew,
            };
            setUser(mapped);
            setEnteredGate(true);
            if (isNew) {
              applyRemoteWelcomeGrant(profile.id, 'Supabase');
              setShowOnboarding(true);
            } else {
              syncWalletFromSupabaseProfile(profile);
            }
          } catch (e) {
            console.error('Supabase profile sync error:', e);
          }
        }
        setAuthReady(true);
      });

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange(async (event, session) => {
        if (event === 'SIGNED_IN' && session?.user) {
          try {
            const { profile, isNew } = await ensureSupabaseProfile(session.user);
            setUser({
              id: profile.id,
              displayName: profile.display_name,
              username: profile.username || undefined,
              email: profile.email,
              country: (profile.country as VexaCountry | 'Other') || 'Thailand',
              dateOfBirth: profile.date_of_birth || '2000-05-15',
              isMinor: profile.is_minor,
              verified: Boolean(session.user.email_confirmed_at),
              role: profile.role,
              memberSince: 'December 2026',
              bio: '',
              isSubscriber: Boolean(profile.is_vip ?? profile.is_subscriber),
              showBadgesPublic: true,
              showLettersPublic: true,
              showActivityPublic: true,
              badges: ['Verified Member'],
              onboardingDone: !isNew,
            });
            setEnteredGate(true);
            setRoute('dashboard');
            if (isNew) {
              applyRemoteWelcomeGrant(profile.id, 'Supabase');
              setShowOnboarding(true);
            } else {
              syncWalletFromSupabaseProfile(profile);
            }
          } catch (e) {
            pushToast(`Could not initialize profile: ${mapAuthErrorMessage(e)}`, 'rose');
          }
        }
      });

      return () => {
        active = false;
        subscription.unsubscribe();
      };
    }

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          const { profile, isNew } = await ensureFirebaseProfile(fbUser);
          setUser({
            id: profile.uid,
            displayName: profile.displayName,
            email: profile.email,
            country: (profile.country as VexaCountry | 'Other') || 'Thailand',
            dateOfBirth: profile.dateOfBirth || '2000-05-15',
            isMinor: Boolean(profile.isMinor),
            verified: fbUser.emailVerified,
            role: profile.role,
            memberSince: 'December 2026',
            bio: profile.bio || '',
            username: profile.username || '',
            favoriteArtistId: profile.favoriteArtistId || '',
            isSubscriber: profile.isSubscriber,
            showBadgesPublic: true,
            showLettersPublic: true,
            showActivityPublic: true,
            badges: ['Verified Member'],
            onboardingDone: !isNew,
          });
          setEnteredGate(true);
          if (isNew) {
            applyRemoteWelcomeGrant(profile.uid, 'Google/Firebase');
            setShowOnboarding(true);
          }
        } catch (err) {
          console.error('Firebase profile sync failed:', err);
        }
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, [applyRemoteWelcomeGrant, pushToast, syncWalletFromSupabaseProfile]);

  const signInWithGoogle = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    setAuthLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await signInWithSupabaseGoogle();
        if (error) {
          return { ok: false, error: mapAuthErrorMessage(error) };
        }
        return { ok: true };
      }

      const fbUser = await signInWithFirebaseGoogle();
      const { profile, isNew } = await ensureFirebaseProfile(fbUser, {
        authProvider: 'google',
      });
      setUser({
        id: profile.uid,
        displayName: profile.displayName,
        email: profile.email,
        country: (profile.country as VexaCountry | 'Other') || 'Thailand',
        dateOfBirth: profile.dateOfBirth || '2000-05-15',
        isMinor: Boolean(profile.isMinor),
        verified: fbUser.emailVerified,
        role: profile.role,
        memberSince: 'December 2026',
        bio: profile.bio || '',
        username: profile.username || '',
        favoriteArtistId: profile.favoriteArtistId || '',
        isSubscriber: profile.isSubscriber,
        showBadgesPublic: true,
        showLettersPublic: true,
        showActivityPublic: true,
        badges: ['Verified Member'],
        onboardingDone: !isNew,
      });
      setEnteredGate(true);
      setRoute('dashboard');
      if (isNew) {
        applyRemoteWelcomeGrant(profile.uid, 'Google');
        setShowOnboarding(true);
      } else {
        pushToast(`Welcome back, ${profile.displayName}.`, 'gold');
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, error: mapAuthErrorMessage(err) };
    } finally {
      setAuthLoading(false);
    }
  }, [applyRemoteWelcomeGrant, pushToast]);

  const signInWithEmail = useCallback(
    async (identifier: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      const cleanId = identifier.trim().replace(/^@+/, '');
      if (!cleanId || !password) {
        return { ok: false, error: 'Please enter your username (or email) and password.' };
      }
      setAuthLoading(true);
      try {
        const isEmail = cleanId.includes('@');
        if (isSupabaseConfigured && supabase) {
          let emailToUse = cleanId.toLowerCase();
          if (!isEmail) {
            const resolved =
              (await lookupEmailByUsernameInSupabase(cleanId)) ||
              findLocalEmailByUsername(cleanId);
            if (!resolved) {
              return {
                ok: false,
                error: `No account found for username "@${cleanId}". Check the spelling or sign in with your email.`,
              };
            }
            emailToUse = resolved;
          }
          const { data, error } = await signInWithSupabaseEmail(emailToUse, password);
          if (error) return { ok: false, error: mapAuthErrorMessage(error) };
          if (data.user) {
            const { profile, isNew } = await ensureSupabaseProfile(data.user);
            if (isNew) applyRemoteWelcomeGrant(profile.id, 'Supabase');
          }
          setEnteredGate(true);
          setAuthModalOpen(false);
          setAuthModalReason(null);
          return { ok: true };
        }

        // Local SHA-256 fallback (supports Username + Password or Email + Password without plaintext storage)
        const localAcct = await verifyLocalAccountLogin(cleanId, password);
        if (localAcct) {
          const isOwner = localAcct.email.toLowerCase() === ADMIN_EMAIL || localAcct.isAdmin;
          setUser({
            id: localAcct.id,
            displayName: localAcct.displayName,
            username: localAcct.username,
            email: localAcct.email,
            country: localAcct.country,
            dateOfBirth: localAcct.dateOfBirth,
            isMinor: localAcct.isMinor,
            verified: true,
            role: isOwner ? 'admin' : 'member',
            isAdmin: isOwner,
            memberSince: 'December 2026',
            bio: '',
            isSubscriber: localAcct.isVip,
            showBadgesPublic: true,
            showLettersPublic: true,
            showActivityPublic: true,
            badges: isOwner ? ['Verified Member', 'Platform Owner'] : ['Verified Member'],
            onboardingDone: true,
          });
          setEnteredGate(true);
          setAuthModalOpen(false);
          setAuthModalReason(null);
          pushToast(`Welcome back, @${localAcct.username}!`, 'gold');
          return { ok: true };
        }

        // Owner quick-check fallback only if signing in with ADMIN_EMAIL when local registry is empty
        return {
          ok: false,
          error: isEmail
            ? 'Invalid email or password. If you are new, please create an account first.'
            : `Username "@${cleanId}" or password is incorrect. Try creating an account first.`,
        };
      } catch (err) {
        return { ok: false, error: mapAuthErrorMessage(err) };
      } finally {
        setAuthLoading(false);
      }
    },
    [applyRemoteWelcomeGrant, pushToast]
  );

  const registerWithEmail = useCallback(
    async (data: {
      displayName: string;
      username: string;
      email: string;
      password: string;
      country: VexaCountry | 'Other';
      dateOfBirth: string;
    }): Promise<{ ok: boolean; error?: string }> => {
      const cleanUsername = (data.username || '').trim().toLowerCase().replace(/^@+/, '');
      if (!/^[a-z0-9_.]{3,24}$/.test(cleanUsername)) {
        return {
          ok: false,
          error: 'A unique username (3–24 letters, numbers, dots, or underscores) is required.',
        };
      }
      if (!data.email.includes('@')) {
        return { ok: false, error: 'Please provide a valid email address for recovery & receipts.' };
      }
      if (data.password.length < 6) {
        return { ok: false, error: 'Password must be at least 6 characters.' };
      }

      setAuthLoading(true);
      const isMinor = calcAge(data.dateOfBirth) < 18;
      const cleanEmail = data.email.trim().toLowerCase();
      const isOwner = cleanEmail === ADMIN_EMAIL;

      try {
        // Strict uniqueness check before creating account
        if (isLocalUsernameTaken(cleanUsername)) {
          return { ok: false, error: `Username "@${cleanUsername}" is already taken. Please pick another.` };
        }
        if (isSupabaseConfigured && supabase) {
          const available = await checkUsernameAvailableInSupabase(cleanUsername);
          if (!available) {
            return { ok: false, error: `Username "@${cleanUsername}" is already taken. Please pick another.` };
          }
          const { data: res, error } = await signUpWithSupabaseEmail(cleanEmail, data.password, {
            displayName: data.displayName,
            username: cleanUsername,
            country: data.country,
            dateOfBirth: data.dateOfBirth,
            isMinor,
          });
          if (error) return { ok: false, error: mapAuthErrorMessage(error) };
          if (res.user && res.session) {
            const { profile, isNew } = await ensureSupabaseProfile(res.user, {
              displayName: data.displayName,
              username: cleanUsername,
              country: data.country,
              dateOfBirth: data.dateOfBirth,
              isMinor,
            });
            if (isNew) {
              applyRemoteWelcomeGrant(profile.id, 'Supabase');
            }
            setEnteredGate(true);
            setAuthModalOpen(false);
            setAuthModalReason(null);
            setShowOnboarding(true);
          } else {
            pushToast('Account created! Please check your email to confirm your address.', 'gold');
          }
          return { ok: true };
        }

        if (isLocalEmailTaken(cleanEmail)) {
          return { ok: false, error: 'An account with this email already exists. Try signing in instead.' };
        }
        const acctId = uid('usr');
        const created = await createLocalAccount({
          id: acctId,
          username: cleanUsername,
          displayName: data.displayName,
          email: cleanEmail,
          password: data.password,
          country: data.country,
          dateOfBirth: data.dateOfBirth,
          isMinor,
          isAdmin: isOwner,
        });
        setUser({
          id: created.id,
          displayName: created.displayName,
          username: created.username,
          email: created.email,
          country: created.country,
          dateOfBirth: created.dateOfBirth,
          isMinor: created.isMinor,
          verified: true,
          role: isOwner ? 'admin' : 'member',
          isAdmin: isOwner,
          memberSince: 'December 2026',
          bio: '',
          isSubscriber: false,
          showBadgesPublic: true,
          showLettersPublic: true,
          showActivityPublic: true,
          badges: isOwner ? ['Verified Member', 'Platform Owner'] : ['Verified Member'],
          onboardingDone: false,
        });
        setWallet((prev) => ({
          ...prev,
          freeTickets: prev.freeTickets + 10,
          hearts: prev.hearts + 15,
          puffs: prev.puffs + 3,
        }));
        setWalletTx((prev) => [
          { id: uid('tx'), currency: 'freeTickets', amount: 10, label: 'Welcome Tickets', source: 'Account Sign-Up', createdAt: nowLabel() },
          { id: uid('tx'), currency: 'hearts', amount: 15, label: 'Welcome Hearts', source: 'Account Sign-Up', createdAt: nowLabel() },
          { id: uid('tx'), currency: 'puffs', amount: 3, label: 'Welcome Puffs', source: 'Account Sign-Up', createdAt: nowLabel() },
          ...prev.slice(0, 77),
        ]);
        setEnteredGate(true);
        setAuthModalOpen(false);
        setAuthModalReason(null);
        setShowOnboarding(true);
        pushToast(`Welcome @${created.username}! +10 Tickets, +15 Hearts & +3 Puffs granted!`, 'gold');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: mapAuthErrorMessage(err) };
      } finally {
        setAuthLoading(false);
      }
    },
    [applyRemoteWelcomeGrant, pushToast]
  );

  const resetPassword = useCallback(
    async (email: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        if (isSupabaseConfigured && supabase) {
          const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
            redirectTo: window.location.origin,
          });
          if (error) return { ok: false, error: mapAuthErrorMessage(error) };
          pushToast('Password reset email sent.', 'gold');
          return { ok: true };
        }
        await sendFirebasePasswordReset(email);
        pushToast('Password reset email sent from Firebase Auth.', 'gold');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: mapAuthErrorMessage(err) };
      }
    },
    [pushToast]
  );

  // Local fallback Auth Actions
  const login = useCallback(
    (email: string, _password: string): boolean => {
      if (!email.includes('@')) {
        pushToast('Please enter a valid email address.', 'rose');
        return false;
      }
      const nextUser: UserAccount = user && user.email === email
        ? user
        : {
            id: uid('usr'),
            displayName: email.split('@')[0].replace(/[^a-zA-Z0-9 ]/g, ' ').trim() || 'VEXA Member',
            email,
            country: 'Thailand',
            dateOfBirth: '2000-05-15',
            isMinor: false,
            verified: true,
            role: 'member',
            memberSince: 'December 2026',
            bio: '',
            isSubscriber: false,
            showBadgesPublic: true,
            showLettersPublic: true,
            showActivityPublic: true,
            badges: ['Founding Visitor'],
            onboardingDone: false,
          };
      setUser(nextUser);
      setEnteredGate(true);
      setRoute('dashboard');
      if (!nextUser.onboardingDone) {
        setShowOnboarding(true);
      }
      pushToast(`Welcome back to VEXA, ${nextUser.displayName}.`, 'gold');
      return true;
    },
    [pushToast, user]
  );

  const register = useCallback(
    (data: {
      displayName: string;
      email: string;
      country: VexaCountry | 'Other';
      dateOfBirth: string;
    }) => {
      const age = calcAge(data.dateOfBirth);
      const isMinor = age < 18;
      const newUser: UserAccount = {
        id: uid('usr'),
        displayName: data.displayName.trim() || 'Star Member',
        email: data.email.trim(),
        country: data.country,
        dateOfBirth: data.dateOfBirth,
        isMinor,
        verified: false,
        role: 'member',
        memberSince: 'December 2026',
        bio: '',
        isSubscriber: false,
        showBadgesPublic: true,
        showLettersPublic: true,
        showActivityPublic: true,
        badges: ['Founding Visitor'],
        onboardingDone: false,
      };
      setUser(newUser);
      setEnteredGate(true);
      setRoute('dashboard');
      setShowOnboarding(true);
      addNotification(
        'Email Verification Pending',
        isMinor
          ? 'Your account includes youth spending safeguards (under 18). Paid purchases are paused until guardian verification.'
          : 'Complete account verification inside Profile to unlock community creation and subscriber allowances.',
        'system'
      );
      pushToast(`Welcome to VEXA, ${newUser.displayName}!`, 'gold');
    },
    [addNotification, pushToast]
  );

  const exploreAsGuest = useCallback(() => {
    const guest: UserAccount = user ?? {
      id: 'guest-local',
      displayName: 'Guest Fan',
      email: 'guest@vexa.local',
      country: 'Thailand',
      dateOfBirth: '2001-01-01',
      isMinor: false,
      verified: true,
      role: 'member',
      memberSince: 'December 2026',
      bio: '',
      isSubscriber: false,
      showBadgesPublic: true,
      showLettersPublic: true,
      showActivityPublic: true,
      badges: ['Founding Visitor'],
      onboardingDone: false,
    };
    setUser(guest);
    setEnteredGate(true);
    setRoute('dashboard');
    if (!guest.onboardingDone) {
      setShowOnboarding(true);
    }
  }, [user]);

  const logout = useCallback(() => {
    void signOutFirebase().catch(() => {});
    if (isSupabaseConfigured && supabase) {
      void supabase.auth.signOut().catch(() => {});
    }
    setUser(null);
    setEnteredGate(false);
    setShowOnboarding(false);
    pushToast('Signed out cleanly.', 'neutral');
  }, [pushToast]);

  const updateProfile = useCallback(
    (patch: Partial<UserAccount>): boolean => {
      if (patch.username !== undefined) {
        const cleaned = patch.username.trim().toLowerCase().replace(/^@+/, '');
        if (cleaned.length > 0 && !/^[a-z0-9_.]{3,24}$/.test(cleaned)) {
          pushToast('Username must be 3–24 letters, numbers, dots, or underscores.', 'rose');
          return false;
        }
        patch = { ...patch, username: cleaned };
      }

      setUser((prev) => {
        if (!prev) return prev;
        const next = { ...prev, ...patch };
        if (patch.bio && patch.bio.trim().length >= 8) {
          updateMissionProgress('m-complete-profile', 1);
        }
        return next;
      });

      if (user?.id && activeAuthProvider === 'supabase' && user.id !== 'guest-local') {
        void updateSupabaseProfileFields(user.id, {
          display_name: patch.displayName,
          username: patch.username,
          country: patch.country,
        });
      }

      pushToast('Profile saved.', 'gold');
      return true;
    },
    [activeAuthProvider, pushToast, updateMissionProgress, user?.id]
  );

  const addArtist = useCallback(
    (input: {
      name: string;
      country: VexaCountry;
      category: string;
      kind: 'solo' | 'group' | 'couple';
      partners?: [string, string];
      workNote?: string;
      imageUrl?: string;
    }): Artist | null => {
      if (!user || user.id === 'guest-local') {
        openAuthModal('Sign in or create an account to nominate a new artist, group, or couple.');
        return null;
      }
      const cleanName = input.name.trim();
      if (!cleanName) return null;
      const duplicate = artistsRef.current.some(
        (a) => a.name.trim().toLowerCase() === cleanName.toLowerCase()
      );
      if (duplicate) {
        pushToast(`"${cleanName}" is already in the VEXA nominee list.`, 'rose');
        return null;
      }

      const id = uid(
        input.kind === 'couple'
          ? 'fan-couple'
          : input.kind === 'group'
            ? 'fan-group'
            : 'fan-solo'
      );
      const newArtist: Artist = {
        id,
        rank: artistsRef.current.length + 1,
        name: cleanName,
        country: input.country,
        category:
          input.category.trim() ||
          (input.kind === 'couple'
            ? 'On-Screen Couple'
            : input.kind === 'group'
              ? 'Music / Idol Group'
              : 'Actor'),
        image_url: input.imageUrl || '',
        is_couple: input.kind === 'couple',
        is_group: input.kind === 'group',
        entry_type: input.kind,
        isFanAdded: true,
        isApproved: true,
        partners: input.kind === 'couple' ? input.partners : undefined,
        partner_images: input.kind === 'couple' ? ['', ''] : undefined,
        wiki_query: input.kind !== 'couple' ? cleanName : undefined,
        partner_wiki_queries: input.kind === 'couple' ? input.partners : undefined,
        work_note: input.workNote?.trim() || 'Added by a fan',
        free_votes: 0,
        paid_votes: 0,
        subscriber_votes: 0,
        promo_votes: 0,
        puffs_count: 0,
      };

      if (input.imageUrl && input.imageUrl.startsWith('data:')) {
        const key = photoStorageKey(id, 'primary');
        uploadedKeysRef.current.add(key);
        void saveUploadedPhoto(key, input.imageUrl).catch(() => {});
      }

      setCustomArtists((prev) => [newArtist, ...prev]);
      setArtists((prev) => [newArtist, ...prev]);

      // Auto-create a dedicated Fandom Community for the newly nominated artist / group / couple
      setCommunities((prev) => {
        if (prev.some((c) => c.artistId === id)) return prev;
        const newComm: Community = {
          id: uid('comm'),
          name: `${newArtist.name} Sanctuary`,
          artistId: id,
          artistName: newArtist.name,
          country: newArtist.country,
          description: `Official fan-created community & 3D Wishing Tree hub for ${newArtist.name}.`,
          creatorName: user.username ? `@${user.username}` : user.displayName,
          creatorVerified: true,
          memberCount: 1,
          joined: true,
          accent: input.kind === 'group' ? 'orchid' : input.kind === 'couple' ? 'rose' : 'gold',
          announcement: `Welcome to ${newArtist.name}'s community! Vote, chat, and decorate their dedicated 3D Wishing Tree.`,
          upcomingEvent: 'Season 2026 Voting Drive & Tree Reveal',
          activityPoints: 10,
          posts: [
            {
              id: uid('post'),
              author: user.username ? `@${user.username}` : user.displayName,
              content: `Just nominated ${newArtist.name} to VEXA 100! Come support them in the arena and leave a sealed wish on their 3D tree.`,
              createdAt: nowLabel(),
              likes: 1,
            },
          ],
        };
        return [newComm, ...prev];
      });

      addNotification(
        `Added ${input.kind === 'group' ? 'Group' : input.kind === 'couple' ? 'Couple' : 'Artist'}`,
        `${newArtist.name} (${newArtist.country}) is now live with a dedicated 3D Tree & Fandom Community.`,
        'awards'
      );
      pushToast(`Added ${newArtist.name}! Dedicated 3D Tree & Fandom Community created.`, 'gold');

      if (!input.imageUrl) {
        window.setTimeout(() => {
          void hydrateArtist(newArtist.id, true);
        }, 250);
      }

      return newArtist;
    },
    [addNotification, hydrateArtist, openAuthModal, pushToast, user]
  );

  const completeOnboarding = useCallback(() => {
    setShowOnboarding(false);
    setUser((prev) => (prev ? { ...prev, onboardingDone: true } : prev));
  }, []);

  const verifyMember = useCallback(() => {
    setUser((prev) =>
      prev
        ? {
            ...prev,
            verified: true,
            badges: prev.badges.includes('Verified Fan')
              ? prev.badges
              : [...prev.badges, 'Verified Fan'],
          }
        : prev
    );
    addAdminLog('Account Verified (Local Demo)', user?.displayName || 'Member');
    pushToast('Account verified in local preview.', 'gold');
  }, [addAdminLog, pushToast, user?.displayName]);

  const toggleAdminRole = useCallback(() => {
    if (!isSuperAdmin) {
      pushToast('Super-Admin access is strictly restricted to the platform owner.', 'rose');
      return;
    }
    pushToast('Super-Admin access verified.', 'orchid');
  }, [isSuperAdmin, pushToast]);

  const toggleSubscription = useCallback(() => {
    if (!user) return;
    if (user.isMinor) {
      pushToast('Paid subscriptions are restricted for under-18 accounts.', 'rose');
      return;
    }
    if (!user.verified) {
      pushToast('Verify your account first before activating subscriber allowances.', 'rose');
      return;
    }
    if (user.isSubscriber) {
      setUser((prev) => (prev ? { ...prev, isSubscriber: false } : prev));
      pushToast('Sandbox subscription cancelled. No real charge was made.', 'neutral');
    } else {
      setUser((prev) =>
        prev
          ? {
              ...prev,
              isSubscriber: true,
              subscriberSince: 'Dec 24, 2026',
              subscriberRenewal: 'Jan 24, 2027 (Sandbox)',
              badges: prev.badges.includes('VEXA Patron')
                ? prev.badges
                : [...prev.badges, 'VEXA Patron'],
            }
          : prev
      );
      recordCurrency('subscriberAllowance', 5, 'Daily Subscriber Allowance (Sandbox)', 'Membership');
      addNotification(
        'Sandbox Subscription Active',
        'Demo mode granted +5 daily subscriber voting allowance tickets. Real Stripe billing requires API keys.',
        'system'
      );
      pushToast('Activated Sandbox Membership (+5 subscriber votes).', 'gold');
    }
  }, [addNotification, pushToast, recordCurrency, user]);

  // Strict calendar-day streak check & missed-day reset
  const evaluateStreaksNow = useCallback(() => {
    let anyReset = false;
    const shareEval = evaluateCalendarStreak(lastShareDate, streakDays);
    if (shareEval.didReset) {
      setStreakDays(0);
      anyReset = true;
      if (user?.id && user.id !== 'guest-local' && isSupabaseConfigured) {
        void updateSupabaseProfileFields(user.id, { streak_days: 0 });
      }
    }
    const checkEval = evaluateCalendarStreak(lastCheckInDate, checkInStreakDays);
    if (checkEval.didReset) {
      setCheckInStreakDays(0);
      anyReset = true;
      if (user?.id && user.id !== 'guest-local' && isSupabaseConfigured) {
        void updateSupabaseProfileFields(user.id, { streak_days: 0 });
      }
    }
    if (anyReset) {
      setStreakResetNotice(
        'You missed a day! Your streak restarted at Day 1 — claim today to begin climbing again!'
      );
    }
  }, [checkInStreakDays, lastCheckInDate, lastShareDate, streakDays, user?.id]);

  // Evaluate calendar streaks automatically on mount / login
  useEffect(() => {
    evaluateStreaksNow();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Pull live seasonConfig from Supabase vexa_settings if configured
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let active = true;
    void fetchSupabaseSetting<Partial<SeasonConfig>>('season_config').then((remote) => {
      if (!active || !remote || typeof remote !== 'object') return;
      setSeasonConfig((prev) => ({ ...prev, ...remote }));
    });
    return () => {
      active = false;
    };
  }, []);

  const performDailyCheckIn = useCallback(() => {
    if (!user || user.id === 'guest-local') {
      openAuthModal('Sign in or create an account to claim daily rewards.');
      return;
    }
    const t = todayStr();
    const checkEval = evaluateCalendarStreak(lastCheckInDate, checkInStreakDays);
    if (checkEval.claimedToday) {
      pushToast('Daily check-in already claimed today (+3 ❤️). Unlocks tomorrow at 00:00 UTC!', 'neutral');
      return;
    }
    const nextCheckStreak = checkEval.didReset ? 1 : checkEval.effectiveStreak + 1;
    setLastCheckInDate(t);
    setCheckInStreakDays(nextCheckStreak);
    setStreakResetNotice(null);
    try {
      window.localStorage.setItem('vexa_last_checkin_date_v1', t);
    } catch {
      // Ignore storage errors
    }
    if (isSupabaseConfigured && user.id !== 'guest-local') {
      void updateSupabaseProfileFields(user.id, {
        last_checkin: t,
        streak_days: nextCheckStreak,
      });
    }
    recordCurrency('hearts', 3, `Daily Check-In (Day ${nextCheckStreak})`, 'Daily Check-In');
    recordCurrency('xp', 15, 'Daily Check-In XP', 'Daily Check-In');
    pushToast(`Day ${nextCheckStreak} check-in claimed! +3 ❤️ Hearts & +15 XP added!`, 'gold');
  }, [checkInStreakDays, lastCheckInDate, openAuthModal, pushToast, recordCurrency, user]);

  const addHeartsAndXp = useCallback(
    (
      delta: number,
      xpDelta: number,
      label: string,
      currency: 'hearts' | 'puffs' = 'hearts'
    ) => {
      if (delta !== 0) {
        recordCurrency(currency, delta, label, '3D Wishing Tree');
      }
      if (xpDelta !== 0) {
        recordCurrency('xp', xpDelta, label, '3D Wishing Tree');
      }
    },
    [recordCurrency]
  );

  const convertTicketsToHearts = useCallback(
    (bundles: number): boolean => {
      const count = Math.floor(bundles);
      if (!Number.isFinite(count) || count <= 0) return false;
      const ticketsNeeded = count * 10;
      if (wallet.freeTickets < ticketsNeeded) {
        pushToast(`Need ${ticketsNeeded} Free Tickets to convert into ${count} Heart(s).`, 'rose');
        return false;
      }
      recordCurrency('freeTickets', -ticketsNeeded, `Converted to ${count} Heart(s)`, 'Exchange');
      recordCurrency('hearts', count, `Converted from ${ticketsNeeded} Tickets`, 'Exchange');
      pushToast(`Exchanged ${ticketsNeeded} Tickets → +${count} ❤️ Heart${count > 1 ? 's' : ''}!`, 'gold');
      return true;
    },
    [pushToast, recordCurrency, wallet.freeTickets]
  );

  // Voting Engine (Hearts ARE Votes: 1 Heart = 1 Vote!)
  const castVote = useCallback(
    ({
      artistId,
      categoryId,
      categoryName,
      ticketType,
      amount,
      isSpecialEvent,
    }: {
      artistId: string;
      categoryId: string;
      categoryName: string;
      ticketType: 'free' | 'purchased' | 'subscriber' | 'promo' | 'hearts';
      amount: number;
      isSpecialEvent?: boolean;
    }): boolean => {
      if (!user || user.id === 'guest-local') {
        openAuthModal('Sign in or create a free account to cast your vote.');
        return false;
      }
      const target = artistsRef.current.find((a) => a.id === artistId);
      if (!target || amount <= 0) return false;

      const currencyMap: Record<typeof ticketType, CurrencyKey> = {
        hearts: 'hearts',
        free: 'freeTickets',
        purchased: 'purchasedTickets',
        subscriber: 'subscriberAllowance',
        promo: 'promoRewards',
      };
      const key = currencyMap[ticketType];
      if (wallet[key] < amount) {
        pushToast(
          ticketType === 'hearts'
            ? 'Not enough Hearts to vote. Claim daily check-in or share!'
            : `Insufficient balance in ${ticketType} tickets.`,
          'rose'
        );
        return false;
      }

      recordCurrency(
        key,
        -amount,
        `Voted for ${target.name}`,
        isSpecialEvent ? 'The Million Vote Moment' : categoryName
      );

      if (isSpecialEvent) {
        setSpecialEventVotes((prev) => ({
          ...prev,
          [artistId]: (prev[artistId] ?? 0) + amount,
        }));
      } else {
        setArtists((prev) =>
          prev.map((a) => {
            if (a.id !== artistId) return a;
            if (ticketType === 'free' || ticketType === 'hearts') {
              return { ...a, free_votes: a.free_votes + amount };
            }
            if (ticketType === 'purchased') return { ...a, paid_votes: a.paid_votes + amount };
            if (ticketType === 'subscriber') {
              return { ...a, subscriber_votes: (a.subscriber_votes ?? 0) + amount };
            }
            return { ...a, promo_votes: (a.promo_votes ?? 0) + amount };
          })
        );
      }

      setVoteHistory((prev) => [
        {
          id: uid('vote'),
          artistId,
          artistName: target.name,
          categoryId,
          categoryName,
          ticketType,
          votes: amount,
          isSpecialEvent,
          createdAt: nowLabel(),
        },
        ...prev.slice(0, 79),
      ]);

      updateMissionProgress('m-cast-vote', 1);
      recordCurrency('xp', 10 * amount, 'Voting participation XP', categoryName);
      pushToast(
        ticketType === 'hearts'
          ? `Voted ${amount} ❤️ Heart${amount > 1 ? 's' : ''} for ${target.name}!`
          : `Recorded ${amount} ${ticketType} vote(s) for ${target.name}.`,
        'gold'
      );
      return true;
    },
    [openAuthModal, pushToast, recordCurrency, updateMissionProgress, user, wallet]
  );

  const purchaseSandboxTickets = useCallback(
    (qty: number): boolean => {
      if (user?.isMinor) {
        pushToast('Youth safeguard: ticket purchases require guardian approval.', 'rose');
        return false;
      }
      recordCurrency(
        'purchasedTickets',
        qty,
        `Sandbox Ticket Pack (${qty} × $1 demo)`,
        'Payment Sandbox'
      );
      pushToast(`Added ${qty} sandbox voting tickets (no real charge).`, 'gold');
      return true;
    },
    [pushToast, recordCurrency, user?.isMinor]
  );

  // Missions & Streak
  const claimMission = useCallback(
    (missionId: string) => {
      if (!user || user.id === 'guest-local') {
        openAuthModal('Sign in or create an account to claim mission rewards.');
        return;
      }
      const m = missions.find((x) => x.id === missionId);
      if (!m || m.claimed || m.progress < m.goal) return;
      setMissions((prev) =>
        prev.map((item) => (item.id === missionId ? { ...item, claimed: true } : item))
      );
      recordCurrency('hearts', m.rewardHearts, m.title, 'Daily Mission');
      recordCurrency('xp', m.rewardXp, m.title, 'Mission XP');
      if (m.rewardTickets) {
        recordCurrency('freeTickets', m.rewardTickets, m.title, 'Mission Bonus');
      }
      if (m.id === 'm-daily-login') {
        setCollectedCardIds((prev) => (prev.includes('cc-ph-1') ? prev : [...prev, 'cc-ph-1']));
      }
      pushToast(`Claimed +${m.rewardHearts} Hearts & +${m.rewardXp} XP!`, 'gold');
    },
    [missions, openAuthModal, pushToast, recordCurrency, user]
  );

  // Daily Share Streak: strict calendar day gating + missed-day reset to Day 1
  const performDailyShare = useCallback(() => {
    if (!user || user.id === 'guest-local') {
      openAuthModal('Sign in or create an account to log your daily share streak.');
      return;
    }
    const t = todayStr();
    const shareEval = evaluateCalendarStreak(lastShareDate, streakDays);
    if (shareEval.claimedToday) {
      pushToast('Daily share already completed today. Unlocks tomorrow at 00:00 UTC!', 'neutral');
      return;
    }
    const nextStreak = shareEval.didReset ? 1 : shareEval.effectiveStreak + 1;
    setStreakDays(nextStreak);
    setLastShareDate(t);
    setStreakResetNotice(null);

    if (isSupabaseConfigured && user.id !== 'guest-local') {
      void updateSupabaseProfileFields(user.id, {
        streak_days: nextStreak,
        last_share_date: t,
      });
    }

    if (nextStreak === 11) {
      const mysteryPool = [10, 20, 40, 60, 80, 100, 120, 140, 160, 180, 200];
      const bonusHearts = mysteryPool[Math.floor(Math.random() * mysteryPool.length)];
      recordCurrency('hearts', bonusHearts, 'Day 11 Mystery Share Gift', 'Streak Milestone');
      recordCurrency('freeTickets', 2, 'Day 11 Share Streak Ticket Gift', 'Streak Milestone');
      setMissions((prev) =>
        prev.map((m) =>
          m.id === 'm-daily-share'
            ? { ...m, progress: 1, rewardHearts: bonusHearts }
            : m
        )
      );
      pushToast(
        `🎉 Day 11 Mystery Gift! You won +${bonusHearts} ❤️ Hearts & +2 Tickets!`,
        'orchid'
      );
      return;
    }

    const reward = nextStreak >= 6 && nextStreak <= 10 ? 10 : 3;
    recordCurrency('hearts', reward, `Daily Share Streak (Day ${nextStreak})`, 'Daily Share');
    setMissions((prev) =>
      prev.map((m) =>
        m.id === 'm-daily-share'
          ? { ...m, progress: 1, rewardHearts: reward }
          : m
      )
    );
    pushToast(`Share verified! Day ${nextStreak} streak — +${reward} ❤️ Hearts added!`, 'gold');
  }, [lastShareDate, openAuthModal, pushToast, recordCurrency, streakDays, user]);

  const claimSpinReward = useCallback(
    (label: string, hearts: number, xp: number, cardId?: string) => {
      const t = todayStr();
      if (dailySpinDate === t) {
        pushToast('You already used today’s free Daily Spin.', 'neutral');
        return;
      }
      setDailySpinDate(t);
      if (hearts > 0) recordCurrency('hearts', hearts, `Daily Spin: ${label}`, 'VEXA Arcade');
      if (xp > 0) recordCurrency('xp', xp, `Daily Spin: ${label}`, 'VEXA Arcade');
      if (cardId) {
        setCollectedCardIds((prev) => (prev.includes(cardId) ? prev : [...prev, cardId]));
      }
      setGameHistory((prev) => [
        {
          id: uid('gh'),
          game: 'Daily Spin',
          scoreLabel: label,
          heartsEarned: hearts,
          xpEarned: xp,
          playedAt: nowLabel(),
        },
        ...prev.slice(0, 39),
      ]);
      pushToast(`Daily Spin reward: ${label}`, 'orchid');
    },
    [dailySpinDate, pushToast, recordCurrency]
  );

  const recordGameResult = useCallback(
    ({
      game,
      scoreLabel,
      hearts,
      xp,
      unlockCardId,
    }: {
      game: string;
      scoreLabel: string;
      hearts: number;
      xp: number;
      unlockCardId?: string;
    }) => {
      const t = todayStr();
      const baseEarned = dailyGameHeartsDate === t ? dailyGameHeartsEarned : 0;
      const remaining = Math.max(0, DAILY_GAME_HEARTS_CAP - baseEarned);
      const actualHearts = Math.min(remaining, hearts);
      const actualXp = Math.max(0, Math.min(120, xp));

      setDailyGameHeartsDate(t);
      setDailyGameHeartsEarned(baseEarned + actualHearts);

      if (actualHearts > 0) recordCurrency('hearts', actualHearts, game, 'VEXA Arcade');
      if (actualXp > 0) recordCurrency('xp', actualXp, game, 'VEXA Arcade');
      if (unlockCardId) {
        setCollectedCardIds((prev) =>
          prev.includes(unlockCardId) ? prev : [...prev, unlockCardId]
        );
      }

      setGameHistory((prev) => [
        {
          id: uid('gh'),
          game,
          scoreLabel,
          heartsEarned: actualHearts,
          xpEarned: actualXp,
          playedAt: nowLabel(),
        },
        ...prev.slice(0, 39),
      ]);
      return { actualHearts, actualXp };
    },
    [dailyGameHeartsDate, dailyGameHeartsEarned, recordCurrency]
  );

  // Photo Uploads with Review Queue
  const requestPhotoUpload = useCallback((artist: Artist, target: PhotoTarget) => {
    pendingUploadRef.current = { artist, target };
    fileInputRef.current?.click();
  }, []);

  const onFileSelected = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      const pending = pendingUploadRef.current;
      pendingUploadRef.current = null;
      if (!file || !pending) return;
      if (!file.type.startsWith('image/')) {
        pushToast('Please choose an image file (JPG, PNG, or WebP).', 'rose');
        return;
      }
      try {
        const compressed = await compressImageFile(file);
        const { artist, target } = pending;
        const key = photoStorageKey(artist.id, target);
        await saveUploadedPhoto(key, compressed);
        uploadedKeysRef.current.add(key);

        const sub: PendingPhotoSubmission = {
          id: uid('psub'),
          artistId: artist.id,
          artistName:
            target === 'partner0' && artist.partners
              ? artist.partners[0]
              : target === 'partner1' && artist.partners
                ? artist.partners[1]
                : artist.name,
          target,
          dataUrl: compressed,
          submittedBy: user?.displayName || 'Fan Contributor',
          submittedAt: nowLabel(),
          status: 'pending',
        };
        setPhotoSubmissions((prev) => [sub, ...prev.slice(0, 19)]);

        // Preview immediately in user's browser while awaiting review for +3 Hearts
        const uploadedPerson = sub.artistName.trim().toLowerCase();
        setArtists((prev) =>
          prev.map((item) => {
            if (item.id === artist.id) {
              if (target === 'primary') return { ...item, image_url: compressed };
              const p0 = item.partner_images?.[0] || '';
              const p1 = item.partner_images?.[1] || '';
              return {
                ...item,
                partner_images: target === 'partner0' ? [compressed, p1] : [p0, compressed],
              };
            }
            if (!item.is_couple && item.name.trim().toLowerCase() === uploadedPerson && !item.image_url) {
              return { ...item, image_url: compressed };
            }
            if (item.is_couple && item.partners) {
              let next0 = item.partner_images?.[0] || '';
              let next1 = item.partner_images?.[1] || '';
              let changed = false;
              if (item.partners[0].trim().toLowerCase() === uploadedPerson && !next0) {
                next0 = compressed;
                changed = true;
              }
              if (item.partners[1].trim().toLowerCase() === uploadedPerson && !next1) {
                next1 = compressed;
                changed = true;
              }
              return changed ? { ...item, partner_images: [next0, next1] } : item;
            }
            return item;
          })
        );

        addNotification(
          'Photo Submitted for Review',
          `Your portrait for ${sub.artistName} is queued in Admin > Photo Review. Once approved, +3 Hearts are rewarded.`,
          'rewards'
        );
        pushToast(`Portrait queued for ${sub.artistName}. Review in Admin to award +3 Hearts.`, 'gold');
      } catch {
        pushToast('Unable to process that image.', 'rose');
      }
    },
    [addNotification, pushToast, user?.displayName]
  );

  const reviewPhotoSubmission = useCallback(
    (submissionId: string, approve: boolean) => {
      const sub = photoSubmissions.find((s) => s.id === submissionId);
      if (!sub || sub.status !== 'pending') return;
      setPhotoSubmissions((prev) =>
        prev.map((s) => (s.id === submissionId ? { ...s, status: approve ? 'approved' : 'rejected' } : s))
      );
      if (approve) {
        recordCurrency('hearts', 3, `Approved Portrait: ${sub.artistName}`, 'Community Review');
        addNotification(
          'Portrait Approved (+3 ❤️)',
          `Your uploaded photo for ${sub.artistName} passed review and earned +3 Hearts.`,
          'rewards'
        );
        addAdminLog('Approved Portrait (+3 Hearts)', sub.artistName);
        pushToast(`Approved ${sub.artistName} portrait (+3 Hearts awarded).`, 'gold');
      } else {
        addAdminLog('Rejected Portrait', sub.artistName);
        pushToast(`Rejected submission for ${sub.artistName}.`, 'neutral');
      }
    },
    [addAdminLog, addNotification, photoSubmissions, pushToast, recordCurrency]
  );

  // Communities
  const toggleJoinCommunity = useCallback(
    (communityId: string) => {
      const target = communities.find((c) => c.id === communityId);
      if (!target) return;
      const joining = !target.joined;
      setCommunities((prev) =>
        prev.map((c) =>
          c.id === communityId
            ? {
                ...c,
                joined: joining,
                memberCount: Math.max(0, c.memberCount + (joining ? 1 : -1)),
                activityPoints: c.activityPoints + (joining ? 15 : 0),
              }
            : c
        )
      );
      if (joining) {
        updateMissionProgress('m-join-community', 1);
        setCollectedCardIds((prev) => (prev.includes('cc-jp-1') ? prev : [...prev, 'cc-jp-1']));
        pushToast(`Joined ${target.name}.`, 'rose');
      } else {
        pushToast(`Left ${target.name}.`, 'neutral');
      }
    },
    [communities, pushToast, updateMissionProgress]
  );

  const createCommunity = useCallback(
    (data: {
      name: string;
      artistId: string;
      description: string;
      accent: 'gold' | 'orchid' | 'rose';
    }): boolean => {
      if (!user?.verified) {
        pushToast('Only verified members can create new communities.', 'rose');
        return false;
      }
      const artist = artistsRef.current.find((a) => a.id === data.artistId);
      if (!artist) return false;
      const com: Community = {
        id: uid('com'),
        name: data.name.trim(),
        artistId: artist.id,
        artistName: artist.name,
        country: artist.country,
        description: data.description.trim(),
        creatorName: user.displayName,
        creatorVerified: true,
        memberCount: 1,
        joined: true,
        accent: data.accent,
        announcement: 'Welcome to our newly founded VEXA sanctuary!',
        upcomingEvent: 'Founding Member Introduction Thread',
        activityPoints: 50,
        posts: [
          {
            id: uid('p'),
            author: user.displayName,
            content: `Founded ${data.name.trim()} for fans of ${artist.name}. Be kind and enjoy the season!`,
            createdAt: 'Just now',
            likes: 1,
          },
        ],
      };
      setCommunities((prev) => [com, ...prev]);
      updateMissionProgress('m-join-community', 1);
      addAdminLog('Community Created', com.name);
      pushToast(`Created ${com.name}!`, 'rose');
      return true;
    },
    [addAdminLog, pushToast, updateMissionProgress, user]
  );

  const postCommunityMessage = useCallback(
    (communityId: string, content: string) => {
      if (!content.trim()) return;
      setCommunities((prev) =>
        prev.map((c) =>
          c.id === communityId
            ? {
                ...c,
                activityPoints: c.activityPoints + 10,
                posts: [
                  {
                    id: uid('p'),
                    author: user?.displayName || 'Member',
                    content: content.trim(),
                    createdAt: 'Just now',
                    likes: 0,
                  },
                  ...c.posts,
                ],
              }
            : c
        )
      );
      recordCurrency('xp', 10, 'Community discussion post', 'Communities');
      pushToast('Posted to community feed (+10 XP).', 'rose');
    },
    [pushToast, recordCurrency, user?.displayName]
  );

  const contributePackage = useCallback(
    (packageId: string, amountUsd: number): boolean => {
      if (user?.isMinor) {
        pushToast('Paid community contributions require an adult verified account.', 'rose');
        return false;
      }
      const pkg = packages.find((p) => p.id === packageId);
      if (!pkg) return false;
      setPackages((prev) =>
        prev.map((p) =>
          p.id === packageId
            ? {
                ...p,
                raisedUsd: Math.min(p.goalUsd, p.raisedUsd + amountUsd),
                contributors: p.contributors + 1,
              }
            : p
        )
      );
      pushToast(`Logged $${amountUsd} sandbox pledge to ${pkg.title}.`, 'gold');
      return true;
    },
    [packages, pushToast, user?.isMinor]
  );

  const isLettersRevealed =
    seasonConfig.globalLettersUnlocked ||
    Date.now() >= Date.parse(letterRevealDate || '2026-12-31T23:59:59Z');

  const setLetterRevealDate = useCallback(
    (iso: string) => {
      const parsed = Date.parse(iso);
      if (!Number.isFinite(parsed)) {
        pushToast('Invalid reveal date.', 'rose');
        return;
      }
      const normalized = new Date(parsed).toISOString();
      setLetterRevealDateState(normalized);
      addAdminLog('Updated Letter Reveal Day', normalized);
      pushToast(`Letter Reveal Day updated to ${new Date(parsed).toLocaleString()}.`, 'gold');
    },
    [addAdminLog, pushToast]
  );

  const openLetterComposerForArtist = useCallback((artistId: string) => {
    setComposePresetArtistId(artistId);
    setRoute('letters');
  }, [setRoute]);

  const clearComposePresetArtistId = useCallback(() => {
    setComposePresetArtistId(null);
  }, []);

  const openTreeForArtist = useCallback((artistId: string) => {
    setTreePresetArtistId(artistId);
    setActiveTreeArtistId(artistId);
    setRouteState('tree');
    try {
      window.history.pushState({ treeArtistId: artistId }, '', `/tree/${encodeURIComponent(artistId)}`);
    } catch {
      // ignore history errors
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const m = window.location.pathname.match(/^\/tree\/([^/]+)\/?$/);
      if (m) {
        const id = decodeURIComponent(m[1]);
        setActiveTreeArtistId(id);
        setRouteState('tree');
      } else {
        setRouteState((prev) => (prev === 'tree' ? 'dashboard' : prev));
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const clearTreePresetArtistId = useCallback(() => {
    setTreePresetArtistId(null);
  }, []);

  // Letters to the Stars (Immutable recipient after submission, privacy isolation, spam flag)
  const saveLetter = useCallback(
    (data: {
      id?: string;
      artistId: string;
      artistName: string;
      title: string;
      body: string;
      theme: LetterTheme;
      signature: string;
      privacy: LetterPrivacy;
      status: 'Draft' | 'Submitted' | 'Pending moderation';
      stationeryId?: string;
      envelopeId?: string;
      waxSealId?: string;
      city?: string;
      countryLabel?: string;
      showName?: boolean;
      showLocation?: boolean;
      withdrawnFromId?: string;
    }): { ok: boolean; error?: string; id?: string } => {
      const cleanTitle = data.title.trim();
      const cleanBody = data.body.trim();
      if (!cleanTitle || !cleanBody) {
        return { ok: false, error: 'Title and message are required.' };
      }

      const showName = data.privacy === 'anonymous' ? false : Boolean(data.showName ?? true);
      const showLocation = data.privacy === 'anonymous' ? false : Boolean(data.showLocation ?? false);
      const authorLabel =
        data.privacy === 'anonymous'
          ? 'Anonymous Fan'
          : showName
            ? data.signature.trim() || user?.displayName || 'VEXA Fan'
            : 'VEXA Fan';

      const normalizedBody = cleanBody.toLowerCase().replace(/\s+/g, ' ');
      const isDuplicateSpam =
        data.status !== 'Draft' &&
        letters.some(
          (existing) =>
            existing.id !== data.id &&
            existing.isOwn &&
            existing.status !== 'Removed' &&
            existing.body.trim().toLowerCase().replace(/\s+/g, ' ') === normalizedBody
        );

      const finalStatus: LetterStatus =
        data.status === 'Draft' ? 'Draft' : 'Pending moderation';

      let savedId: string | undefined = data.id;
      if (data.id) {
        const existing = letters.find((l) => l.id === data.id);
        if (!existing) return { ok: false, error: 'Draft not found.' };
        if (existing.isLocked || existing.recipientIdImmutable) {
          return {
            ok: false,
            error: 'This letter is already submitted and locked. Withdraw it first to submit a replacement.',
          };
        }
        setLetters((prev) =>
          prev.map((l) =>
            l.id === data.id
              ? {
                  ...l,
                  artistId: data.artistId,
                  artistName: data.artistName,
                  title: cleanTitle,
                  body: cleanBody,
                  theme: data.theme,
                  signature: showName ? data.signature.trim() || authorLabel : 'Anonymous Fan',
                  privacy: data.privacy,
                  status: finalStatus,
                  authorName: authorLabel,
                  stationeryId: data.stationeryId || l.stationeryId || 'stat-cream',
                  envelopeId: data.envelopeId || l.envelopeId || 'env-champagne',
                  waxSealId: data.waxSealId || l.waxSealId || 'seal-star',
                  city: showLocation ? (data.city || '').trim() : '',
                  countryLabel: showLocation ? (data.countryLabel || '').trim() : '',
                  showName,
                  showLocation,
                  recipientIdImmutable: finalStatus !== 'Draft',
                  isLocked: finalStatus !== 'Draft',
                  spamFlag: isDuplicateSpam,
                  submittedAt: finalStatus !== 'Draft' ? new Date().toISOString() : undefined,
                  createdAt: finalStatus !== 'Draft' ? 'Submitted just now' : 'Draft updated',
                }
              : l
          )
        );
      } else {
        savedId = uid('let');
        const entry: StarLetter = {
          id: savedId,
          artistId: data.artistId,
          artistName: data.artistName,
          title: cleanTitle,
          body: cleanBody,
          theme: data.theme,
          signature: showName ? data.signature.trim() || authorLabel : 'Anonymous Fan',
          privacy: data.privacy,
          status: finalStatus,
          createdAt: finalStatus === 'Draft' ? 'Draft saved' : nowLabel(),
          submittedAt: finalStatus !== 'Draft' ? new Date().toISOString() : undefined,
          authorName: authorLabel,
          authorId: user?.id || 'guest-local',
          recipientIdImmutable: finalStatus !== 'Draft',
          isLocked: finalStatus !== 'Draft',
          stationeryId: data.stationeryId || 'stat-cream',
          envelopeId: data.envelopeId || 'env-champagne',
          waxSealId: data.waxSealId || 'seal-star',
          city: showLocation ? (data.city || '').trim() : '',
          countryLabel: showLocation ? (data.countryLabel || '').trim() : '',
          showName,
          showLocation,
          withdrawnFromId: data.withdrawnFromId,
          spamFlag: isDuplicateSpam,
          reportCount: 0,
          isOwn: true,
        };
        setLetters((prev) => [entry, ...prev]);
      }

      if (finalStatus !== 'Draft') {
        updateMissionProgress('m-write-letter', 1);
        setCollectedCardIds((prev) => {
          const next = new Set(prev);
          next.add('cc-th-3');
          next.add('cc-ev-2');
          return Array.from(next);
        });
        addNotification(
          'Letter Sealed & Submitted',
          `Your letter "${cleanTitle}" to ${data.artistName} is sealed inside their tree until January 2, 2027.`,
          'letters'
        );
        pushToast(
          isDuplicateSpam
            ? 'Letter submitted & flagged for duplicate check in moderation.'
            : `Letter sealed & locked for ${data.artistName} until January 2, 2027.`,
          'gold'
        );
      } else {
        pushToast('Editable draft saved.', 'neutral');
      }
      return { ok: true, id: savedId };
    },
    [addNotification, letters, pushToast, updateMissionProgress, user?.displayName, user?.id]
  );

  const withdrawLetter = useCallback(
    (letterId: string) => {
      const target = letters.find((l) => l.id === letterId && l.isOwn);
      if (!target) return;
      setLetters((prev) =>
        prev.map((l) =>
          l.id === letterId
            ? { ...l, status: 'Removed', moderationNote: 'Withdrawn by author.' }
            : l
        )
      );
      addNotification(
        'Letter Withdrawn',
        `You withdrew "${target.title}". You may now submit a corrected replacement.`,
        'letters'
      );
      pushToast('Letter withdrawn. You can now write a corrected replacement.', 'neutral');
    },
    [addNotification, letters, pushToast]
  );

  const reportLetter = useCallback(
    (letterId: string, reason: string) => {
      const target = letters.find((l) => l.id === letterId);
      if (!target || target.privacy === 'private') return;
      const cleanReason = reason.trim() || 'Inappropriate content';
      const rep: LetterReport = {
        id: uid('lrep'),
        letterId: target.id,
        letterTitle: target.title,
        artistName: target.artistName,
        reason: cleanReason,
        reportedBy: user?.displayName || 'Community Member',
        status: 'Open',
        createdAt: nowLabel(),
      };
      setLetterReports((prev) => [rep, ...prev.slice(0, 59)]);
      setLetters((prev) =>
        prev.map((l) => (l.id === letterId ? { ...l, reportCount: (l.reportCount ?? 0) + 1 } : l))
      );
      pushToast('Report sent to moderation team.', 'orchid');
    },
    [letters, pushToast, user?.displayName]
  );

  const resolveLetterReport = useCallback(
    (reportId: string, status: LetterReport['status']) => {
      setLetterReports((prev) =>
        prev.map((r) => (r.id === reportId ? { ...r, status } : r))
      );
      pushToast(`Report marked ${status}.`, 'neutral');
    },
    [pushToast]
  );

  const moderateLetter = useCallback(
    (letterId: string, status: LetterStatus, note?: string) => {
      const target = letters.find((l) => l.id === letterId);
      if (!target) return;
      // Recipient (artistId/artistName) is strictly immutable and never mutated by moderation
      setLetters((prev) =>
        prev.map((l) =>
          l.id === letterId ? { ...l, status, moderationNote: note } : l
        )
      );
      setLetterModerationLogs((prev) => [
        {
          id: uid('lmod'),
          letterId: target.id,
          letterTitle: target.title,
          artistName: target.artistName,
          action: status,
          reason: note || 'Moderator review completed',
          moderator: user?.displayName || 'Admin',
          createdAt: nowLabel(),
        },
        ...prev.slice(0, 79),
      ]);
      addAdminLog(`Letter ${status}`, `"${target.title}" (${target.artistName})`);
      addNotification(
        `Letter Status: ${status}`,
        `Your letter "${target.title}" is now marked ${status}.${note ? ` Note: ${note}` : ''}`,
        'letters'
      );
      pushToast(`Marked letter as ${status}.`, 'orchid');
    },
    [addAdminLog, addNotification, letters, pushToast, user?.displayName]
  );

  // Universal Payment Client Helpers (server-authoritative via /api/payments/*)
  const refreshPaymentData = useCallback(async () => {
    try {
      const cfgRes = await fetch('/api/payments/config');
      if (cfgRes.ok) {
        const cfg = (await cfgRes.json()) as PaymentConfigResponse;
        setPaymentConfig(cfg);
        if (cfg.letterRevealDate && !init.letterRevealDate) {
          setLetterRevealDateState(cfg.letterRevealDate);
        }
      }
      const userId = user?.id;
      if (userId) {
        const txHeaders: Record<string, string> = {};
        if (user?.role === 'admin') txHeaders['x-vexa-admin-preview'] = 'true';
        const txRes = await fetch(`/api/payments/transactions?userId=${encodeURIComponent(userId)}`, {
          headers: txHeaders,
        });
        if (txRes.ok) {
          const data = (await txRes.json()) as {
            transactions?: PaymentTransaction[];
            ownedItemIds?: string[];
          };
          if (Array.isArray(data.transactions)) setTransactions(data.transactions);
          if (Array.isArray(data.ownedItemIds)) setServerOwnedItemIds(data.ownedItemIds);
        }
      }
    } catch {
      // Backend unreachable (e.g. offline preview) — keep existing UI state intact
    }
  }, [init.letterRevealDate, user?.id, user?.role]);

  useEffect(() => {
    void refreshPaymentData();
  }, [refreshPaymentData]);

  const requireSignIn = useCallback(() => {
    setActiveCheckoutProductId(null);
    openAuthModal('Please sign in or create an account to continue.');
  }, [openAuthModal]);

  const openCheckout = useCallback(
    (productId: string) => {
      if (!user || user.id === 'guest-local') {
        requireSignIn();
        return;
      }
      if (user.isMinor) {
        pushToast('Paid digital purchases are paused for under-18 accounts.', 'rose');
        return;
      }
      setActiveCheckoutProductId(productId);
    },
    [pushToast, requireSignIn, user]
  );

  const closeCheckout = useCallback(() => {
    setActiveCheckoutProductId(null);
  }, []);

  const startCheckoutSession = useCallback(
    async (opts: {
      productId: string;
      marketCode: string;
      paymentMethod: string;
      expectedAmount?: number;
    }) => {
      const userId = user?.id || 'guest-local';
      try {
        const idempotencyKey = `${userId}:${opts.productId}:${opts.marketCode}:${Date.now().toString(36)}`;
        const res = await fetch('/api/payments/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...opts,
            userId,
            userDisplayName: user?.displayName || 'VEXA Member',
            idempotencyKey,
          }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          message?: string;
          configured?: boolean;
          transaction?: PaymentTransaction;
        };
        if (data.transaction) {
          setTransactions((prev) => [
            data.transaction!,
            ...prev.filter((t) => t.id !== data.transaction!.id),
          ]);
        }
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || 'Could not initiate checkout session.' };
        }
        return {
          ok: true,
          configured: data.configured,
          message: data.message,
          transaction: data.transaction,
        };
      } catch {
        return { ok: false, error: 'Payment backend unreachable.' };
      }
    },
    [user?.displayName, user?.id]
  );

  const cancelCheckoutSession = useCallback(
    async (txId: string): Promise<boolean> => {
      try {
        const res = await fetch(`/api/payments/transactions/${encodeURIComponent(txId)}/cancel`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: user?.id || 'guest-local' }),
        });
        const data = (await res.json()) as { ok?: boolean; transaction?: PaymentTransaction; error?: string };
        if (data.transaction) {
          setTransactions((prev) => prev.map((t) => (t.id === txId ? data.transaction! : t)));
        }
        if (!res.ok || !data.ok) {
          pushToast(data.error || 'Could not cancel session.', 'rose');
          return false;
        }
        pushToast('Checkout session cancelled. No charge made and no items granted.', 'neutral');
        return true;
      } catch {
        pushToast('Could not reach payment server.', 'rose');
        return false;
      }
    },
    [pushToast, user?.id]
  );

  const requestRefundForTx = useCallback(
    async (txId: string, reason: string): Promise<boolean> => {
      try {
        const res = await fetch(`/api/payments/transactions/${encodeURIComponent(txId)}/refund-request`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: user?.id || 'guest-local', reason }),
        });
        const data = (await res.json()) as { ok?: boolean; transaction?: PaymentTransaction; error?: string };
        if (data.transaction) {
          setTransactions((prev) => prev.map((t) => (t.id === txId ? data.transaction! : t)));
        }
        if (!res.ok || !data.ok) {
          pushToast(data.error || 'Refund request could not be submitted.', 'rose');
          return false;
        }
        pushToast('Refund review request submitted.', 'orchid');
        return true;
      } catch {
        pushToast('Could not reach payment server.', 'rose');
        return false;
      }
    },
    [pushToast, user?.id]
  );

  const updateAdminPaymentConfig = useCallback(
    async (payload: {
      letterRevealDate?: string;
      productUpdates?: Array<{ id: string; active?: boolean; prices?: Record<string, number> }>;
    }): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await fetch('/api/payments/config', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-vexa-admin-preview': user?.role === 'admin' ? 'true' : 'false',
          },
          body: JSON.stringify(payload),
        });
        const data = (await res.json()) as { ok?: boolean; config?: PaymentConfigResponse; error?: string };
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || 'Failed to update configuration.' };
        }
        if (data.config) {
          setPaymentConfig(data.config);
          setLetterRevealDateState(data.config.letterRevealDate);
        }
        addAdminLog('Updated Payment / Reveal Config', payload.letterRevealDate || 'Catalog prices');
        pushToast('Saved server configuration.', 'gold');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Payment server unreachable.' };
      }
    },
    [addAdminLog, pushToast, user?.role]
  );

  // Admin helpers
  const addCategory = useCallback(
    (cat: Omit<AwardCategory, 'id'>) => {
      const item: AwardCategory = { ...cat, id: uid('cat') };
      setCategories((prev) => [item, ...prev]);
      addAdminLog('Created Award Category', item.title);
      pushToast(`Added category "${item.title}".`, 'gold');
    },
    [addAdminLog, pushToast]
  );

  const grantPromoVotesToSpecialWinner = useCallback(() => {
    const entries = Object.entries(specialEventVotes).sort((a, b) => b[1] - a[1]);
    if (entries.length === 0) return;
    const [winnerId] = entries[0];
    const winner = artistsRef.current.find((a) => a.id === winnerId);
    if (!winner) return;
    setArtists((prev) =>
      prev.map((a) =>
        a.id === winnerId ? { ...a, promo_votes: (a.promo_votes ?? 0) + 1_000_000 } : a
      )
    );
    addAdminLog('Distributed 1,000,000 Promo Votes', winner.name);
    addNotification(
      'The Million Vote Moment Winner',
      `${winner.name} received the 1,000,000 promotional vote award in the audited promo column.`,
      'events'
    );
    pushToast(`Distributed 1,000,000 promo votes to ${winner.name}.`, 'gold');
  }, [addAdminLog, addNotification, pushToast, specialEventVotes]);

  const awardMostLettersWinner = useCallback(() => {
    if (letterBonusAwardedArtistId) {
      pushToast('The +5,000 Most Letters bonus has already been awarded.', 'neutral');
      return;
    }
    const counts = new Map<string, number>();
    for (const l of letters) {
      if (l.status === 'Draft' || l.status === 'Removed' || l.status === 'Rejected') continue;
      counts.set(l.artistId, (counts.get(l.artistId) ?? 0) + 1);
    }
    const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
    if (sorted.length === 0) {
      pushToast('No submitted letters yet to determine a winner.', 'rose');
      return;
    }
    const [winnerId, count] = sorted[0];
    const winner = artistsRef.current.find((a) => a.id === winnerId);
    if (!winner) return;
    setArtists((prev) =>
      prev.map((a) =>
        a.id === winnerId ? { ...a, promo_votes: (a.promo_votes ?? 0) + 5_000 } : a
      )
    );
    setLetterBonusAwardedArtistId(winnerId);
    addAdminLog('Awarded +5,000 Most Letters Bonus Votes', `${winner.name} (${count} letters)`);
    addNotification(
      'Most Letters Winner (+5,000 Votes)',
      `${winner.name} led with ${count} sealed letters on Reveal Day and received +5,000 bonus votes!`,
      'events'
    );
    pushToast(`Awarded +5,000 bonus votes to ${winner.name} (${count} letters)!`, 'gold');
  }, [addAdminLog, addNotification, letterBonusAwardedArtistId, letters, pushToast]);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const updateSeasonConfig = useCallback(
    (patch: Partial<SeasonConfig>) => {
      if (!isSuperAdmin) {
        pushToast('Super-Admin access required.', 'rose');
        return;
      }
      setSeasonConfig((prev) => {
        const next = { ...prev, ...patch };
        if (isSupabaseConfigured) {
          void saveSupabaseSetting('season_config', next);
        }
        return next;
      });
      addAdminLog('Updated Season / Event Config', Object.keys(patch).join(', '));
      pushToast('Season settings saved.', 'gold');
    },
    [addAdminLog, isSuperAdmin, pushToast]
  );

  const adminUpdateArtist = useCallback(
    (artistId: string, patch: Partial<Artist>) => {
      if (!isSuperAdmin) {
        pushToast('Super-Admin access required.', 'rose');
        return;
      }
      const normalizedPatch: Partial<Artist> = { ...patch };
      if (patch.entry_type) {
        normalizedPatch.is_couple = patch.entry_type === 'couple';
        normalizedPatch.is_group = patch.entry_type === 'group';
      }
      setArtists((prev) =>
        prev.map((a) => (a.id === artistId ? { ...a, ...normalizedPatch } : a))
      );
      setCustomArtists((prev) =>
        prev.map((a) => (a.id === artistId ? { ...a, ...normalizedPatch } : a))
      );
      setArtistOverrides((prev) => ({
        ...prev,
        [artistId]: { ...(prev[artistId] || {}), ...normalizedPatch },
      }));
      addAdminLog('Edited Nominee', `${artistId} (${Object.keys(normalizedPatch).join(', ')})`);
      pushToast('Nominee updated.', 'gold');
    },
    [addAdminLog, isSuperAdmin, pushToast]
  );

  const adminDeleteArtist = useCallback(
    (artistId: string) => {
      if (!isSuperAdmin) {
        pushToast('Super-Admin access required.', 'rose');
        return;
      }
      const target = artistsRef.current.find((a) => a.id === artistId);
      setArtists((prev) => prev.filter((a) => a.id !== artistId));
      setCustomArtists((prev) => prev.filter((a) => a.id !== artistId));
      setDeletedArtistIds((prev) => (prev.includes(artistId) ? prev : [...prev, artistId]));
      addAdminLog('Removed Nominee', target?.name || artistId);
      pushToast(`Removed ${target?.name || 'nominee'} from listings.`, 'orchid');
    },
    [addAdminLog, isSuperAdmin, pushToast]
  );

  const adminUpdatePackage = useCallback(
    (packageId: string, patch: Partial<Pick<CommunityPackage, 'goalUsd' | 'raisedUsd' | 'title'>>) => {
      if (!isSuperAdmin) {
        pushToast('Super-Admin access required.', 'rose');
        return;
      }
      setPackages((prev) => prev.map((p) => (p.id === packageId ? { ...p, ...patch } : p)));
      addAdminLog('Updated Billboard Drive', `${packageId}`);
      pushToast('Billboard Drive updated.', 'gold');
    },
    [addAdminLog, isSuperAdmin, pushToast]
  );

  const adminDeleteCommunityPost = useCallback(
    (communityId: string, postId: string) => {
      if (!isSuperAdmin) {
        pushToast('Super-Admin access required.', 'rose');
        return;
      }
      setCommunities((prev) =>
        prev.map((c) =>
          c.id === communityId
            ? { ...c, posts: c.posts.filter((p) => p.id !== postId) }
            : c
        )
      );
      addAdminLog('Deleted Community Post', `${communityId}:${postId}`);
      pushToast('Removed community message.', 'orchid');
    },
    [addAdminLog, isSuperAdmin, pushToast]
  );

  const adminToggleGlobalLettersUnlocked = useCallback(
    async (unlocked: boolean) => {
      if (!isSuperAdmin) {
        pushToast('Super-Admin access required.', 'rose');
        return;
      }
      setSeasonConfig((prev) => {
        const next = { ...prev, globalLettersUnlocked: unlocked };
        if (isSupabaseConfigured) {
          void saveSupabaseSetting('season_config', next);
        }
        return next;
      });
      await setGlobalTreesUnlocked(unlocked);
      addAdminLog('Global Holiday Reveal Switch', unlocked ? 'UNLOCKED' : 'LOCKED');
      pushToast(
        unlocked ? 'All 3D tree letters UNLOCKED globally.' : 'All 3D tree letters LOCKED until Reveal Day.',
        'gold'
      );
    },
    [addAdminLog, isSuperAdmin, pushToast]
  );

  const adminApplyWalletDelta = useCallback(
    (delta: { hearts?: number; freeTickets?: number; puffs?: number }) => {
      if (!isSuperAdmin) {
        pushToast('Super-Admin access required.', 'rose');
        return;
      }
      if (delta.hearts) recordCurrency('hearts', delta.hearts, 'Super-Admin Wallet Adjustment', 'Admin');
      if (delta.freeTickets) recordCurrency('freeTickets', delta.freeTickets, 'Super-Admin Wallet Adjustment', 'Admin');
      if (delta.puffs) recordCurrency('puffs', delta.puffs, 'Super-Admin Wallet Adjustment', 'Admin');
      addAdminLog('Admin Wallet Adjustment', JSON.stringify(delta));
      pushToast('Wallet updated.', 'gold');
    },
    [addAdminLog, isSuperAdmin, pushToast, recordCurrency]
  );

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <VexaContext.Provider
      value={{
        route,
        setRoute,
        theme,
        toggleTheme,
        enteredGate,
        setEnteredGate,
        showOnboarding,
        setShowOnboarding,
        activeCategoryFilter,
        setActiveCategoryFilter,
        user,
        isSuperAdmin,
        authModalOpen,
        authModalReason,
        openAuthModal,
        closeAuthModal,
        authReady,
        authLoading,
        activeAuthProvider,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        resetPassword,
        login,
        register,
        exploreAsGuest,
        logout,
        updateProfile,
        completeOnboarding,
        toggleSubscription,
        toggleAdminRole,
        verifyMember,
        artists,
        addArtist,
        hydrateArtist,
        handleImageError,
        retryMissingPortraits,
        isRetryingMissing,
        exportSeedJson,
        selectedArtistId,
        setSelectedArtistId,
        requestPhotoUpload,
        wallet,
        walletTx,
        voteHistory,
        specialEventVotes,
        castVote,
        convertTicketsToHearts,
        addHeartsAndXp,
        purchaseSandboxTickets,
        missions,
        streakDays,
        checkInStreakDays,
        lastCheckInDate,
        lastShareDate,
        streakResetNotice,
        dismissStreakResetNotice,
        evaluateStreaksNow,
        performDailyCheckIn,
        claimMission,
        performDailyShare,
        dailySpinDate,
        claimSpinReward,
        dailyGameHeartsEarned,
        dailyGameHeartsCap: DAILY_GAME_HEARTS_CAP,
        recordGameResult,
        collectedCardIds,
        gameHistory,
        communities,
        packages,
        toggleJoinCommunity,
        createCommunity,
        postCommunityMessage,
        contributePackage,
        letters,
        letterReports,
        letterModerationLogs,
        letterRevealDate,
        isLettersRevealed,
        letterBonusAwardedArtistId,
        awardMostLettersWinner,
        setLetterRevealDate,
        composePresetArtistId,
        clearComposePresetArtistId,
        openLetterComposerForArtist,
        treePresetArtistId,
        activeTreeArtistId,
        clearTreePresetArtistId,
        openTreeForArtist,
        saveLetter,
        withdrawLetter,
        reportLetter,
        resolveLetterReport,
        moderateLetter,
        paymentConfig,
        transactions,
        serverOwnedItemIds,
        activeCheckoutProductId,
        openCheckout,
        closeCheckout,
        refreshPaymentData,
        refreshSupabaseWallet,
        requireSignIn,
        startCheckoutSession,
        cancelCheckoutSession,
        requestRefundForTx,
        updateAdminPaymentConfig,
        categories,
        addCategory,
        photoSubmissions,
        reviewPhotoSubmission,
        adminLogs,
        grantPromoVotesToSpecialWinner,
        seasonConfig,
        updateSeasonConfig,
        adminUpdateArtist,
        adminDeleteArtist,
        adminUpdatePackage,
        adminDeleteCommunityPost,
        adminToggleGlobalLettersUnlocked,
        adminApplyWalletDelta,
        notifications,
        unreadCount,
        markAllNotificationsRead,
        markNotificationRead,
        toasts,
        pushToast,
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={onFileSelected}
        className="hidden"
        aria-hidden="true"
      />
      {children}
    </VexaContext.Provider>
  );
};

export function useVexa(): VexaContextValue {
  const ctx = useContext(VexaContext);
  if (!ctx) throw new Error('useVexa must be used within VexaProvider');
  return ctx;
}
