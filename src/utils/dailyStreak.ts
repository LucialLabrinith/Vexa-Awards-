/**
 * Calendar-day (UTC YYYY-MM-DD) streak & unlock countdown helpers.
 * Guarantees rewards can only be claimed once per calendar day and missed days reset to Day 0 (-> Day 1 on next claim).
 */

export function getUtcDateStr(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function getYesterdayUtcDateStr(now: Date = new Date()): string {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function getMsUntilNextUtcMidnight(now: Date = new Date()): number {
  const nextMidnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0, 0);
  return Math.max(0, nextMidnight - now.getTime());
}

export function formatCountdownHms(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export interface StreakEvaluation {
  /** Effective streak before today's claim (0 means next claim starts at Day 1). */
  effectiveStreak: number;
  /** True if the user previously had a streak > 0 and missed at least 1 full calendar day. */
  didReset: boolean;
  /** True if today's date already matches lastDate (locked until tomorrow). */
  claimedToday: boolean;
}

export function evaluateCalendarStreak(
  lastDate: string | null | undefined,
  currentStreak: number,
  now: Date = new Date()
): StreakEvaluation {
  const safeStreak = Number.isFinite(currentStreak) && currentStreak > 0 ? Math.floor(currentStreak) : 0;
  const cleanLast = (lastDate || '').trim().slice(0, 10);

  if (!cleanLast) {
    return { effectiveStreak: 0, didReset: false, claimedToday: false };
  }

  const today = getUtcDateStr(now);
  const yesterday = getYesterdayUtcDateStr(now);

  if (cleanLast === today) {
    return { effectiveStreak: safeStreak, didReset: false, claimedToday: true };
  }
  if (cleanLast === yesterday) {
    return { effectiveStreak: safeStreak, didReset: false, claimedToday: false };
  }
  // Older than yesterday -> strictly missed at least 1 calendar day, reset to Day 0 (restarts at Day 1)
  return {
    effectiveStreak: 0,
    didReset: safeStreak > 0,
    claimedToday: false,
  };
}
