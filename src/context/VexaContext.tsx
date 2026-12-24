import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { INITIAL_ARTISTS } from '../data/seedData';
import {
  AWARD_CATEGORIES,
  COMMUNITY_PACKAGES,
  INITIAL_COMMUNITIES,
  INITIAL_LETTERS,
  INITIAL_MISSIONS,
  INITIAL_NOTIFICATIONS,
  MUSIC_GROUP_NAMES,
} from '../data/platformData';
import type {
  AdminLogEntry,
  Artist,
  AwardCategory,
  Community,
  CommunityPackage,
  CurrencyKey,
  GameHistoryEntry,
  LetterPrivacy,
  LetterStatus,
  LetterTheme,
  MissionItem,
  NotificationItem,
  PageRoute,
  PendingPhotoSubmission,
  PhotoTarget,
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
  ensureSupabaseProfile,
  isSupabaseConfigured,
  signInWithSupabaseEmail,
  signInWithSupabaseGoogle,
  signUpWithSupabaseEmail,
  supabase,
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
  lastShareDate: string;
  dailySpinDate: string;
  dailyGameHeartsDate: string;
  dailyGameHeartsEarned: number;
  collectedCardIds: string[];
  gameHistory: GameHistoryEntry[];
  communities: Community[];
  packages: CommunityPackage[];
  letters: StarLetter[];
  notifications: NotificationItem[];
  adminLogs: AdminLogEntry[];
  categories: AwardCategory[];
  photoSubmissions: PendingPhotoSubmission[];
  customArtists?: Artist[];
}

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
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
    if (raw) return JSON.parse(raw) as Partial<PersistedPlatformState>;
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
  customArtists: Artist[] = []
): Artist[] {
  const legacy = loadLegacyVotes();
  const baseList: Artist[] = INITIAL_ARTISTS.map((base) => {
    const is_group = MUSIC_GROUP_NAMES.has(base.name);
    const sv = savedVotes?.[base.id];
    const lv = legacy[base.id];
    const free_votes = sv ? sv.free : lv ? lv.free : base.free_votes;
    const paid_votes = sv ? sv.paid : lv ? lv.paid : base.paid_votes;
    const subscriber_votes = sv?.sub ?? 0;
    const promo_votes = sv?.promo ?? 0;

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
  const mergedCustom = customArtists
    .filter((ca) => !(ca.is_couple && ca.name.trim().toLowerCase() === 'aouboom'))
    .map((ca) => {
      const sv = savedVotes?.[ca.id];
      return {
        ...ca,
        isFanAdded: true,
        free_votes: sv ? sv.free : ca.free_votes,
        paid_votes: sv ? sv.paid : ca.paid_votes,
        subscriber_votes: sv?.sub ?? ca.subscriber_votes ?? 0,
        promo_votes: sv?.promo ?? ca.promo_votes ?? 0,
      };
    });
  return [...mergedCustom, ...baseList];
}

function defaultWallet(): WalletBalances {
  let startingHearts = 10;
  try {
    const lh = localStorage.getItem(LEGACY_HEARTS_KEY);
    if (lh !== null && Number.isFinite(Number(lh))) {
      startingHearts = Math.max(10, Number(lh));
    }
  } catch {
    // ignore
  }
  return {
    hearts: startingHearts,
    freeTickets: 5,
    purchasedTickets: 0,
    subscriberAllowance: 0,
    promoRewards: 0,
    puffs: 2,
    xp: 60,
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
  authReady: boolean;
  authLoading: boolean;
  activeAuthProvider: 'firebase' | 'supabase' | 'local';
  signInWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  signInWithEmail: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  registerWithEmail: (data: {
    displayName: string;
    username?: string;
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
    ticketType: 'free' | 'purchased' | 'subscriber' | 'promo';
    amount: number;
    isSpecialEvent?: boolean;
  }) => boolean;
  purchaseSandboxTickets: (qty: number) => boolean;

  // Missions & Arcade
  missions: MissionItem[];
  streakDays: number;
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

  // Letters to the Stars
  letters: StarLetter[];
  saveLetter: (data: {
    id?: string;
    artistId: string;
    artistName: string;
    title: string;
    body: string;
    theme: LetterTheme;
    signature: string;
    privacy: LetterPrivacy;
    status: 'Draft' | 'Submitted';
  }) => void;
  moderateLetter: (letterId: string, status: LetterStatus, note?: string) => void;

  // Admin & Moderation
  categories: AwardCategory[];
  addCategory: (cat: Omit<AwardCategory, 'id'>) => void;
  photoSubmissions: PendingPhotoSubmission[];
  reviewPhotoSubmission: (submissionId: string, approve: boolean) => void;
  adminLogs: AdminLogEntry[];
  grantPromoVotesToSpecialWinner: () => void;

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

  const [theme, setTheme] = useState<ThemeMode>(init.theme || 'dark');
  const [enteredGate, setEnteredGate] = useState<boolean>(Boolean(init.enteredGate && init.user));
  const [route, setRoute] = useState<PageRoute>('dashboard');
  const [showOnboarding, setShowOnboarding] = useState<boolean>(false);
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string | null>(null);
  const [selectedArtistId, setSelectedArtistId] = useState<string | null>(null);

  const [user, setUser] = useState<UserAccount | null>(init.user ?? null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [authLoading, setAuthLoading] = useState<boolean>(false);
  const activeAuthProvider: 'firebase' | 'supabase' | 'local' = isSupabaseConfigured
    ? 'supabase'
    : 'firebase';
  const appliedWelcomeUidRef = useRef<string | null>(null);
  const [customArtists, setCustomArtists] = useState<Artist[]>(() => init.customArtists ?? []);
  const [artists, setArtists] = useState<Artist[]>(() =>
    buildInitialArtists(init.votesMap, init.customArtists ?? [])
  );
  const [wallet, setWallet] = useState<WalletBalances>(() => init.wallet ?? defaultWallet());
  const [walletTx, setWalletTx] = useState<WalletTransaction[]>(
    init.walletTx ?? [
      {
        id: 'tx-welcome-h',
        currency: 'hearts',
        amount: 10,
        label: 'Welcome Introductory Reward',
        source: 'First Entry',
        createdAt: 'Welcome',
      },
      {
        id: 'tx-welcome-t',
        currency: 'freeTickets',
        amount: 5,
        label: 'Season Opening Free Tickets',
        source: 'Awards Season 2026',
        createdAt: 'Welcome',
      },
      {
        id: 'tx-welcome-p',
        currency: 'puffs',
        amount: 2,
        label: 'Configurable Puffs Balance',
        source: 'Community Preview',
        createdAt: 'Welcome',
      },
    ]
  );
  const [specialEventVotes, setSpecialEventVotes] = useState<Record<string, number>>(
    init.specialEventVotes ?? {
      'couple-3': 18420,
      'solo-43': 17650,
      'couple-1': 16900,
      'couple-38': 15240,
      'solo-97': 14120,
    }
  );
  const [voteHistory, setVoteHistory] = useState<VoteRecord[]>(init.voteHistory ?? []);
  const [missions, setMissions] = useState<MissionItem[]>(init.missions ?? INITIAL_MISSIONS);
  const [streakDays, setStreakDays] = useState<number>(init.streakDays ?? 1);
  const [lastShareDate, setLastShareDate] = useState<string>(init.lastShareDate ?? '');
  const [dailySpinDate, setDailySpinDate] = useState<string>(init.dailySpinDate ?? '');
  const [dailyGameHeartsDate, setDailyGameHeartsDate] = useState<string>(
    init.dailyGameHeartsDate ?? todayStr()
  );
  const [dailyGameHeartsEarned, setDailyGameHeartsEarned] = useState<number>(
    init.dailyGameHeartsDate === todayStr() ? (init.dailyGameHeartsEarned ?? 0) : 0
  );
  const [collectedCardIds, setCollectedCardIds] = useState<string[]>(
    init.collectedCardIds ?? ['cc-kr-3', 'cc-id-1', 'cc-ev-1']
  );
  const [gameHistory, setGameHistory] = useState<GameHistoryEntry[]>(init.gameHistory ?? []);
  const [communities, setCommunities] = useState<Community[]>(
    init.communities ?? INITIAL_COMMUNITIES
  );
  const [packages, setPackages] = useState<CommunityPackage[]>(
    init.packages ?? COMMUNITY_PACKAGES
  );
  const [letters, setLetters] = useState<StarLetter[]>(init.letters ?? INITIAL_LETTERS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    init.notifications ?? INITIAL_NOTIFICATIONS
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
        lastShareDate,
        dailySpinDate,
        dailyGameHeartsDate,
        dailyGameHeartsEarned,
        collectedCardIds,
        gameHistory: gameHistory.slice(0, 40),
        communities,
        packages,
        letters: letters.slice(0, 60),
        notifications: notifications.slice(0, 35),
        adminLogs: adminLogs.slice(0, 40),
        categories,
        photoSubmissions: photoSubmissions.slice(0, 20),
        customArtists: customArtists.map((ca) => ({ ...ca, image_url: ca.image_url.startsWith('data:') ? '' : ca.image_url })),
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
    lastShareDate,
    dailySpinDate,
    dailyGameHeartsDate,
    dailyGameHeartsEarned,
    collectedCardIds,
    gameHistory,
    communities,
    packages,
    letters,
    notifications,
    adminLogs,
    categories,
    photoSubmissions,
    customArtists,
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
              email: profile.email,
              country: (profile.country as VexaCountry | 'Other') || 'Thailand',
              dateOfBirth: profile.date_of_birth || '2000-05-15',
              isMinor: profile.is_minor,
              verified: Boolean(session.user.email_confirmed_at),
              role: profile.role,
              memberSince: 'December 2026',
              bio: '',
              isSubscriber: profile.is_subscriber,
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
              email: profile.email,
              country: (profile.country as VexaCountry | 'Other') || 'Thailand',
              dateOfBirth: profile.date_of_birth || '2000-05-15',
              isMinor: profile.is_minor,
              verified: Boolean(session.user.email_confirmed_at),
              role: profile.role,
              memberSince: 'December 2026',
              bio: '',
              isSubscriber: profile.is_subscriber,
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
  }, [applyRemoteWelcomeGrant, pushToast]);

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
    async (email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      setAuthLoading(true);
      try {
        if (isSupabaseConfigured && supabase) {
          const { data, error } = await signInWithSupabaseEmail(email, password);
          if (error) return { ok: false, error: mapAuthErrorMessage(error) };
          if (data.user) {
            const { profile, isNew } = await ensureSupabaseProfile(data.user);
            if (isNew) applyRemoteWelcomeGrant(profile.id, 'Supabase');
          }
          setEnteredGate(true);
          setRoute('dashboard');
          return { ok: true };
        }

        const fbUser = await signInWithFirebaseEmail(email, password);
        const { profile, isNew } = await ensureFirebaseProfile(fbUser, {
          authProvider: 'password',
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
          applyRemoteWelcomeGrant(profile.uid, 'Email');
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
    },
    [applyRemoteWelcomeGrant, pushToast]
  );

  const registerWithEmail = useCallback(
    async (data: {
      displayName: string;
      username?: string;
      email: string;
      password: string;
      country: VexaCountry | 'Other';
      dateOfBirth: string;
    }): Promise<{ ok: boolean; error?: string }> => {
      setAuthLoading(true);
      const isMinor = calcAge(data.dateOfBirth) < 18;
      const cleanUsername = (data.username || '').trim().toLowerCase().replace(/^@+/, '');
      try {
        if (isSupabaseConfigured && supabase) {
          const { data: res, error } = await signUpWithSupabaseEmail(data.email, data.password, {
            displayName: data.displayName,
            country: data.country,
            dateOfBirth: data.dateOfBirth,
            isMinor,
          });
          if (error) return { ok: false, error: mapAuthErrorMessage(error) };
          if (res.user && res.session) {
            const { profile, isNew } = await ensureSupabaseProfile(res.user, {
              displayName: data.displayName,
              country: data.country,
              dateOfBirth: data.dateOfBirth,
              isMinor,
            });
            if (isNew) applyRemoteWelcomeGrant(profile.id, 'Supabase');
            setEnteredGate(true);
            setRoute('dashboard');
            setShowOnboarding(true);
          } else {
            pushToast('Account created! Please check your email to confirm your address.', 'gold');
          }
          return { ok: true };
        }

        const fbUser = await signUpWithFirebaseEmail(data.email, data.password, data.displayName);
        const { profile } = await ensureFirebaseProfile(fbUser, {
          displayName: data.displayName,
          username: cleanUsername || undefined,
          country: data.country,
          dateOfBirth: data.dateOfBirth,
          isMinor,
          authProvider: 'password',
        });
        setUser({
          id: profile.uid,
          displayName: profile.displayName,
          username: cleanUsername || profile.username || '',
          email: profile.email,
          country: (profile.country as VexaCountry | 'Other') || 'Thailand',
          dateOfBirth: data.dateOfBirth,
          isMinor,
          verified: fbUser.emailVerified,
          role: profile.role,
          memberSince: 'December 2026',
          bio: '',
          isSubscriber: false,
          showBadgesPublic: true,
          showLettersPublic: true,
          showActivityPublic: true,
          badges: ['Verified Member'],
          onboardingDone: false,
        });
        applyRemoteWelcomeGrant(profile.uid, 'Email');
        setEnteredGate(true);
        setRoute('dashboard');
        setShowOnboarding(true);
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

      if (user?.id && activeAuthProvider === 'firebase' && auth.currentUser?.uid === user.id) {
        void updateFirebaseProfileFields(user.id, {
          displayName: patch.displayName,
          username: patch.username,
          favoriteArtistId: patch.favoriteArtistId,
          bio: patch.bio,
          country: patch.country,
        }).catch(() => {
          // Non-blocking sync warning already logged by handleFirestoreError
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
      const cleanName = input.name.trim();
      if (!cleanName) return null;
      const duplicate = artistsRef.current.some(
        (a) =>
          a.name.trim().toLowerCase() === cleanName.toLowerCase() &&
          a.is_couple === (input.kind === 'couple')
      );
      if (duplicate) {
        pushToast(`"${cleanName}" is already in the VEXA nominee list.`, 'rose');
        return null;
      }

      const id = uid(input.kind === 'couple' ? 'fan-couple' : 'fan-solo');
      const newArtist: Artist = {
        id,
        rank: artistsRef.current.length + 1,
        name: cleanName,
        country: input.country,
        category: input.category.trim() || (input.kind === 'couple' ? 'On-Screen Couple' : input.kind === 'group' ? 'Music Group' : 'Actor'),
        image_url: input.imageUrl || '',
        is_couple: input.kind === 'couple',
        is_group: input.kind === 'group',
        isFanAdded: true,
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
      addNotification(
        'Added Your Own Artist',
        `${newArtist.name} (${newArtist.country}) is now live across Discovery, Voting, Trees, Communities & Letters.`,
        'awards'
      );
      pushToast(`Added ${newArtist.name}! You can now vote, build a community, or decorate their tree.`, 'gold');

      if (!input.imageUrl) {
        window.setTimeout(() => {
          void hydrateArtist(newArtist.id, true);
        }, 250);
      }

      return newArtist;
    },
    [addNotification, hydrateArtist, pushToast]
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
    setUser((prev) => {
      if (!prev) return prev;
      const nextRole = prev.role === 'admin' ? 'member' : 'admin';
      pushToast(
        nextRole === 'admin'
          ? 'Switched to Administrator preview mode.'
          : 'Returned to standard Member mode.',
        'orchid'
      );
      return { ...prev, role: nextRole };
    });
  }, [pushToast]);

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

  // Voting Engine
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
      ticketType: 'free' | 'purchased' | 'subscriber' | 'promo';
      amount: number;
      isSpecialEvent?: boolean;
    }): boolean => {
      const target = artistsRef.current.find((a) => a.id === artistId);
      if (!target || amount <= 0) return false;

      const currencyMap: Record<typeof ticketType, CurrencyKey> = {
        free: 'freeTickets',
        purchased: 'purchasedTickets',
        subscriber: 'subscriberAllowance',
        promo: 'promoRewards',
      };
      const key = currencyMap[ticketType];
      if (wallet[key] < amount) {
        pushToast(`Insufficient balance in ${ticketType} tickets.`, 'rose');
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
            if (ticketType === 'free') return { ...a, free_votes: a.free_votes + amount };
            if (ticketType === 'purchased') return { ...a, paid_votes: a.paid_votes + amount };
            if (ticketType === 'subscriber')
              return { ...a, subscriber_votes: (a.subscriber_votes ?? 0) + amount };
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
      pushToast(`Recorded ${amount} ${ticketType} vote(s) for ${target.name}.`, 'gold');
      return true;
    },
    [pushToast, recordCurrency, updateMissionProgress, wallet]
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
    [missions, pushToast, recordCurrency]
  );

  const performDailyShare = useCallback(() => {
    const t = todayStr();
    if (lastShareDate === t) {
      pushToast('Daily share already completed today. Come back tomorrow!', 'neutral');
      return;
    }
    const nextStreak = streakDays + 1;
    const reward = nextStreak >= 6 && nextStreak <= 10 ? 5 : 3;
    setStreakDays(nextStreak);
    setLastShareDate(t);
    setMissions((prev) =>
      prev.map((m) =>
        m.id === 'm-daily-share'
          ? { ...m, progress: 1, rewardHearts: reward }
          : m
      )
    );
    if (nextStreak === 11) {
      recordCurrency('freeTickets', 2, 'Day 11 Share Streak Gift', 'Streak Milestone');
      pushToast('Day 11 Special Gift unlocked: +2 Free Voting Tickets!', 'orchid');
    } else {
      pushToast(`Share verified! Streak day ${nextStreak} — claim +${reward} Hearts.`, 'gold');
    }
  }, [lastShareDate, pushToast, recordCurrency, streakDays]);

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
                memberCount: Math.max(1, c.memberCount + (joining ? 1 : -1)),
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

  // Letters to the Stars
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
      status: 'Draft' | 'Submitted';
    }) => {
      const authorLabel =
        data.privacy === 'anonymous'
          ? 'Anonymous Fan'
          : user?.displayName || data.signature || 'VEXA Fan';

      if (data.id) {
        setLetters((prev) =>
          prev.map((l) =>
            l.id === data.id
              ? { ...l, ...data, authorName: authorLabel, createdAt: 'Updated just now' }
              : l
          )
        );
      } else {
        const entry: StarLetter = {
          id: uid('let'),
          artistId: data.artistId,
          artistName: data.artistName,
          title: data.title.trim(),
          body: data.body.trim(),
          theme: data.theme,
          signature: data.signature.trim() || authorLabel,
          privacy: data.privacy,
          status: data.status,
          createdAt: nowLabel(),
          authorName: authorLabel,
          isOwn: true,
        };
        setLetters((prev) => [entry, ...prev]);
      }

      if (data.status === 'Submitted') {
        updateMissionProgress('m-write-letter', 1);
        setCollectedCardIds((prev) => {
          const next = new Set(prev);
          next.add('cc-th-3');
          next.add('cc-ev-2');
          return Array.from(next);
        });
        addNotification(
          'Letter Submitted for Moderation',
          `Your letter "${data.title}" to ${data.artistName} is awaiting review before any public display.`,
          'letters'
        );
        pushToast(`Letter sealed & submitted to moderation.`, 'gold');
      } else {
        pushToast('Letter saved as draft.', 'neutral');
      }
    },
    [addNotification, pushToast, updateMissionProgress, user?.displayName]
  );

  const moderateLetter = useCallback(
    (letterId: string, status: LetterStatus, note?: string) => {
      const target = letters.find((l) => l.id === letterId);
      if (!target) return;
      setLetters((prev) =>
        prev.map((l) =>
          l.id === letterId ? { ...l, status, moderationNote: note } : l
        )
      );
      addAdminLog(`Letter ${status}`, `"${target.title}" (${target.artistName})`);
      addNotification(
        `Letter Status: ${status}`,
        `Your letter "${target.title}" is now marked ${status}.${note ? ` Note: ${note}` : ''}`,
        'letters'
      );
      pushToast(`Marked letter as ${status}.`, 'orchid');
    },
    [addAdminLog, addNotification, letters, pushToast]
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

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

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
        purchaseSandboxTickets,
        missions,
        streakDays,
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
        saveLetter,
        moderateLetter,
        categories,
        addCategory,
        photoSubmissions,
        reviewPhotoSubmission,
        adminLogs,
        grantPromoVotesToSpecialWinner,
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
