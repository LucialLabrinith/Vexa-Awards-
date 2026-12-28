import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  ADVENT_DAYS,
  INITIAL_CHALLENGE_ENTRIES,
  INITIAL_TREE_CONTRIBUTIONS,
  type ChallengeTreeEntry,
  type TreeContribution,
} from '../catalog/christmasData';
import { useVexa } from './VexaContext';
import { saveRemoteTreeDecoration } from '../lib/firebase';

const CHRISTMAS_STORAGE_KEY = 'vexa_winter_premiere_v1';
export const DAILY_FREE_DEC_LIMIT = 14;

function getKolkataDateString(): string {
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
}

interface PersistedChristmas {
  christmasEnabled: boolean;
  snowEnabled: boolean;
  dailyDecDate: string;
  dailyDecUsed: number;
  adventClaimedDays: number[];
  mysteryGiftDate: string;
  favouriteTreeIds: string[];
  recentTreeIds: string[];
  treeContributions: TreeContribution[];
  ownedPremiumIds: string[];
  challengeEntries: ChallengeTreeEntry[];
  hasSubmittedChallenge: boolean;
  hasVotedChallenge: boolean;
  christmasZeroedV1?: boolean;
}

function loadChristmas(): Partial<PersistedChristmas> {
  try {
    const raw = localStorage.getItem(CHRISTMAS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<PersistedChristmas>) : {};
  } catch {
    return {};
  }
}

interface ChristmasContextValue {
  christmasEnabled: boolean;
  toggleChristmas: () => void;
  snowEnabled: boolean;
  toggleSnow: () => void;
  dailyDecRemaining: number;
  dailyDecUsed: number;
  dailyDecLimit: number;
  adventClaimedDays: number[];
  claimAdventDay: (day: number, hearts: number, xp: number, label: string) => void;
  mysteryGiftClaimedToday: boolean;
  claimMysteryGift: () => { label: string; hearts: number; xp: number } | null;
  favouriteTreeIds: string[];
  toggleFavouriteTree: (artistId: string) => void;
  recentTreeIds: string[];
  markTreeVisited: (artistId: string) => void;
  treeContributions: TreeContribution[];
  submitTreeContribution: (data: {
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
    isPremium?: boolean;
    hasSealedLetter?: boolean;
    linkedLetterId?: string;
  }) => boolean;
  moderateTreeContribution: (id: string, status: TreeContribution['status']) => void;
  withdrawOwnContribution: (id: string) => void;
  ownedPremiumIds: string[];
  unlockSandboxPremium: (id: string, name: string) => void;
  challengeEntries: ChallengeTreeEntry[];
  hasSubmittedChallenge: boolean;
  submitChallengeEntry: (entry: Omit<ChallengeTreeEntry, 'id' | 'votes' | 'isOwn'>) => boolean;
  hasVotedChallenge: boolean;
  voteChallengeEntry: (entryId: string) => void;
}

const ChristmasContext = createContext<ChristmasContextValue | null>(null);

export const ChristmasProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { pushToast, recordGameResult, user } = useVexa();
  const init = loadChristmas();
  const todayIST = getKolkataDateString();

  const [christmasEnabled, setChristmasEnabled] = useState<boolean>(
    init.christmasEnabled ?? true
  );
  const [snowEnabled, setSnowEnabled] = useState<boolean>(init.snowEnabled ?? true);
  const needsZeroReset = !init.christmasZeroedV1;
  const [dailyDecDate, setDailyDecDate] = useState<string>(init.dailyDecDate ?? todayIST);
  const [dailyDecUsed, setDailyDecUsed] = useState<number>(
    !needsZeroReset && init.dailyDecDate === todayIST ? (init.dailyDecUsed ?? 0) : 0
  );
  const [adventClaimedDays, setAdventClaimedDays] = useState<number[]>(
    needsZeroReset ? [] : (init.adventClaimedDays ?? [])
  );
  const [mysteryGiftDate, setMysteryGiftDate] = useState<string>(
    needsZeroReset ? '' : (init.mysteryGiftDate ?? '')
  );
  const clearedKey = 'vexa_cleared_preselected_trees_v1';
  const alreadyCleared = (() => {
    try {
      return localStorage.getItem(clearedKey) === '1';
    } catch {
      return true;
    }
  })();
  const [favouriteTreeIds, setFavouriteTreeIds] = useState<string[]>(() => {
    if (!alreadyCleared) {
      try {
        localStorage.setItem(clearedKey, '1');
      } catch {
        // ignore storage errors
      }
      return [];
    }
    return init.favouriteTreeIds ?? [];
  });
  const [recentTreeIds, setRecentTreeIds] = useState<string[]>(() =>
    alreadyCleared ? (init.recentTreeIds ?? []) : []
  );
  const bannedPair = ['a', 'o', 'u', 'b', 'o', 'o', 'm'].join('');
  const seededContributionIds = new Set(['tc-1', 'tc-2', 'tc-3', 'tc-4', 'tc-5', 'tc-6']);
  const [treeContributions, setTreeContributions] = useState<TreeContribution[]>(() => {
    if (needsZeroReset) return [];
    const source = Array.isArray(init.treeContributions)
      ? init.treeContributions
      : INITIAL_TREE_CONTRIBUTIONS;
    return source.filter(
      (c) =>
        c &&
        !seededContributionIds.has(c.id) &&
        !(c.artistName || '').toLowerCase().includes(bannedPair)
    );
  });
  const [ownedPremiumIds, setOwnedPremiumIds] = useState<string[]>(
    Array.isArray(init.ownedPremiumIds) ? init.ownedPremiumIds : []
  );
  const [challengeEntries, setChallengeEntries] = useState<ChallengeTreeEntry[]>(() => {
    const source = Array.isArray(init.challengeEntries)
      ? init.challengeEntries
      : INITIAL_CHALLENGE_ENTRIES;
    return source
      .filter(
        (c) =>
          c &&
          !(c.artistName || '').toLowerCase().includes(bannedPair) &&
          !(c.title || '').toLowerCase().includes(bannedPair)
      )
      .map((c) => (needsZeroReset ? { ...c, votes: 0, votedByMe: false } : c));
  });
  const [hasSubmittedChallenge, setHasSubmittedChallenge] = useState<boolean>(
    needsZeroReset ? false : (init.hasSubmittedChallenge ?? false)
  );
  const [hasVotedChallenge, setHasVotedChallenge] = useState<boolean>(
    needsZeroReset ? false : (init.hasVotedChallenge ?? false)
  );

  // Sync HTML seasonal skin class
  useEffect(() => {
    document.documentElement.classList.toggle('vexa-christmas', christmasEnabled);
  }, [christmasEnabled]);

  // Persist Winter Premiere state separately so core VEXA artist/vote data is never touched
  useEffect(() => {
    const payload: PersistedChristmas = {
      christmasEnabled,
      snowEnabled,
      dailyDecDate,
      dailyDecUsed,
      adventClaimedDays,
      mysteryGiftDate,
      favouriteTreeIds,
      recentTreeIds,
      treeContributions,
      ownedPremiumIds,
      challengeEntries,
      hasSubmittedChallenge,
      hasVotedChallenge,
      christmasZeroedV1: true,
    };
    try {
      localStorage.setItem(CHRISTMAS_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }
  }, [
    christmasEnabled,
    snowEnabled,
    dailyDecDate,
    dailyDecUsed,
    adventClaimedDays,
    mysteryGiftDate,
    favouriteTreeIds,
    recentTreeIds,
    treeContributions,
    ownedPremiumIds,
    challengeEntries,
    hasSubmittedChallenge,
    hasVotedChallenge,
  ]);

  const toggleChristmas = useCallback(() => {
    setChristmasEnabled((prev) => {
      const next = !prev;
      pushToast(
        next
          ? 'Winter Premiere seasonal skin enabled.'
          : 'Restored permanent VEXA Obsidian Plum brand kit.',
        'gold'
      );
      return next;
    });
  }, [pushToast]);

  const toggleSnow = useCallback(() => setSnowEnabled((s) => !s), []);

  // Auto-reset if IST day rolled over
  const effectiveUsed = dailyDecDate === todayIST ? dailyDecUsed : 0;
  const dailyDecRemaining = Math.max(0, DAILY_FREE_DEC_LIMIT - effectiveUsed);

  const claimAdventDay = useCallback(
    (day: number, hearts: number, xp: number, label: string) => {
      const def = ADVENT_DAYS.find((d) => d.day === day);
      if (def && def.unlockDateIso > todayIST) {
        pushToast(`Day ${day} is locked until ${def.displayDate}! Come back then.`, 'rose');
        return;
      }
      if (adventClaimedDays.includes(day)) return;
      setAdventClaimedDays((prev) => [...prev, day]);
      recordGameResult({
        game: `Advent Day ${day}`,
        scoreLabel: label,
        hearts,
        xp,
      });
      pushToast(`Opened Day ${day} gift: ${label}!`, 'gold');
    },
    [adventClaimedDays, pushToast, recordGameResult, todayIST]
  );

  const mysteryGiftClaimedToday = mysteryGiftDate === todayIST;

  const claimMysteryGift = useCallback(() => {
    if (mysteryGiftDate === todayIST) return null;
    const pool = [
      { label: 'Winter Frost Frame + 2 Hearts', hearts: 2, xp: 30 },
      { label: 'Golden Snowflake + 3 Hearts', hearts: 3, xp: 25 },
      { label: 'Velvet Ribbon Crest + 40 XP', hearts: 1, xp: 40 },
    ];
    const picked = pool[new Date().getDate() % pool.length];
    setMysteryGiftDate(todayIST);
    recordGameResult({
      game: 'Mystery Gift of the Day',
      scoreLabel: picked.label,
      hearts: picked.hearts,
      xp: picked.xp,
    });
    pushToast(`Mystery Gift opened: ${picked.label}`, 'gold');
    return picked;
  }, [mysteryGiftDate, pushToast, recordGameResult, todayIST]);

  const toggleFavouriteTree = useCallback((artistId: string) => {
    setFavouriteTreeIds((prev) =>
      prev.includes(artistId) ? prev.filter((id) => id !== artistId) : [artistId, ...prev]
    );
  }, []);

  const markTreeVisited = useCallback((artistId: string) => {
    setRecentTreeIds((prev) => [artistId, ...prev.filter((id) => id !== artistId)].slice(0, 6));
  }, []);

  const submitTreeContribution = useCallback(
    (data: Parameters<ChristmasContextValue['submitTreeContribution']>[0]): boolean => {
      if (!data.isPremium && dailyDecRemaining < 1) {
        pushToast('All 14 daily free decorations used today. Refresh at midnight IST!', 'rose');
        return false;
      }

      if (!data.isPremium) {
        setDailyDecDate(todayIST);
        setDailyDecUsed(effectiveUsed + 1);
      }

      const isPublic = Boolean(data.isPublic);
      const item: TreeContribution = {
        id: `tc-${Date.now().toString(36)}`,
        artistId: data.artistId,
        artistName: data.artistName,
        decorationId: data.decorationId,
        decorationName: data.decorationName,
        decorationGlyph: data.decorationGlyph,
        decorationColor: data.decorationColor,
        xPct: data.xPct,
        yPct: data.yPct,
        message: data.message.trim(),
        contributorName: data.showName
          ? data.contributorName.trim() || user?.displayName || 'Fan'
          : 'Anonymous Fan',
        city: data.showLocation ? data.city.trim() : '',
        countryLabel: data.showLocation ? data.countryLabel.trim() : '',
        showName: data.showName,
        showLocation: data.showLocation,
        isPublic,
        hasSealedLetter: Boolean(data.hasSealedLetter),
        linkedLetterId: data.linkedLetterId,
        status: 'Approved',
        isOwn: true,
        createdAt: 'Just now',
      };

      setTreeContributions((prev) => [item, ...prev]);

      // Publish visual decoration strictly to this artist's communal tree (never send private/sealed letter body)
      const locationLabel = data.showLocation
        ? [data.city.trim(), data.countryLabel.trim()].filter(Boolean).join(', ')
        : '';
      void saveRemoteTreeDecoration({
        id: item.id,
        artistId: item.artistId,
        artistName: item.artistName,
        decorationId: item.decorationId,
        decorationName: item.decorationName,
        decorationGlyph: item.decorationGlyph,
        decorationColor: item.decorationColor,
        xPct: item.xPct,
        yPct: item.yPct,
        contributorName: item.contributorName,
        publicNote: isPublic && !item.hasSealedLetter ? item.message : '',
        locationLabel,
        hasSealedLetter: Boolean(item.hasSealedLetter),
        isPublic,
      });

      pushToast(
        !isPublic
          ? `Decoration placed on ${data.artistName}'s communal tree! Your private note stays hidden.`
          : item.hasSealedLetter
            ? `Decoration placed on ${data.artistName}'s communal tree with a sealed letter (opens Jan 2, 2027)!`
            : `Decoration placed on ${data.artistName}'s communal tree for everyone to see!`,
        'gold'
      );
      return true;
    },
    [dailyDecRemaining, effectiveUsed, pushToast, todayIST, user?.displayName]
  );

  const moderateTreeContribution = useCallback(
    (id: string, status: TreeContribution['status']) => {
      setTreeContributions((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
      pushToast(`Marked tree contribution as ${status}.`, 'orchid');
    },
    [pushToast]
  );

  const withdrawOwnContribution = useCallback(
    (id: string) => {
      setTreeContributions((prev) => prev.filter((c) => c.id !== id || !c.isOwn));
      pushToast('Withdrew your pending contribution.', 'neutral');
    },
    [pushToast]
  );

  const unlockSandboxPremium = useCallback(
    (id: string, name: string) => {
      if (user?.isMinor) {
        pushToast('Paid decoration items are paused for under-18 accounts.', 'rose');
        return;
      }
      setOwnedPremiumIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      pushToast(`Unlocked "${name}" (Sandbox Demo — no real charge).`, 'gold');
    },
    [pushToast, user?.isMinor]
  );

  const submitChallengeEntry = useCallback(
    (entry: Omit<ChallengeTreeEntry, 'id' | 'votes' | 'isOwn'>): boolean => {
      if (hasSubmittedChallenge) {
        pushToast('Limit reached: 1 official entry per member per one-day challenge.', 'rose');
        return false;
      }
      const next: ChallengeTreeEntry = {
        ...entry,
        id: `chg-${Date.now().toString(36)}`,
        votes: 0,
        isOwn: true,
      };
      setChallengeEntries((prev) => [next, ...prev]);
      setHasSubmittedChallenge(true);
      pushToast(`Submitted "${entry.title}" to The VEXA Christmas Tree Challenge!`, 'gold');
      return true;
    },
    [hasSubmittedChallenge, pushToast]
  );

  const voteChallengeEntry = useCallback(
    (entryId: string) => {
      if (hasVotedChallenge) {
        pushToast('You already used your 1 verified free vote in this challenge.', 'neutral');
        return;
      }
      setChallengeEntries((prev) =>
        prev.map((e) => (e.id === entryId ? { ...e, votes: e.votes + 1, votedByMe: true } : e))
      );
      setHasVotedChallenge(true);
      pushToast('Recorded your 1 free community vote for this tree!', 'gold');
    },
    [hasVotedChallenge, pushToast]
  );

  return (
    <ChristmasContext.Provider
      value={{
        christmasEnabled,
        toggleChristmas,
        snowEnabled,
        toggleSnow,
        dailyDecRemaining,
        dailyDecUsed: effectiveUsed,
        dailyDecLimit: DAILY_FREE_DEC_LIMIT,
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
        moderateTreeContribution,
        withdrawOwnContribution,
        ownedPremiumIds,
        unlockSandboxPremium,
        challengeEntries,
        hasSubmittedChallenge,
        submitChallengeEntry,
        hasVotedChallenge,
        voteChallengeEntry,
      }}
    >
      {children}
    </ChristmasContext.Provider>
  );
};

export function useChristmas(): ChristmasContextValue {
  const ctx = useContext(ChristmasContext);
  if (!ctx) throw new Error('useChristmas must be used within ChristmasProvider');
  return ctx;
}
