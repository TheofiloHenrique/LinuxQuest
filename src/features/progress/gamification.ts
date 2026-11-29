import { NAVIGATION_TRAIL } from '@/content/missions/navigation-and-files';
import type { ProgressData, ProgressStreak } from './types';

export interface LevelInfo {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
}

export const XP_PER_LEVEL = 100;

export function getLevelInfo(xp: number): LevelInfo {
  const safeXp = Math.max(0, Math.floor(xp));
  const level = Math.floor(safeXp / XP_PER_LEVEL) + 1;
  const currentLevelXp = safeXp % XP_PER_LEVEL;
  const progressPercent = Math.round((currentLevelXp / XP_PER_LEVEL) * 100);

  return {
    level,
    currentLevelXp,
    nextLevelXp: XP_PER_LEVEL,
    progressPercent,
  };
}

export const BADGE_IDS = ['first-steps', 'navigator', 'file-smith', 'trail-master'] as const;

export type BadgeId = (typeof BADGE_IDS)[number];

export function computeEarnedBadges(data: ProgressData): string[] {
  const completed = new Set(Object.keys(data.completedMissions));
  const earned = new Set(data.badges);

  if (completed.size >= 1) {
    earned.add('first-steps');
  }
  if (completed.has('where-am-i') && completed.has('look-around') && completed.has('step-inside')) {
    earned.add('navigator');
  }
  if (
    completed.has('create-workspace') &&
    completed.has('empty-files') &&
    completed.has('safe-copy') &&
    completed.has('rename-and-move') &&
    completed.has('clean-up')
  ) {
    earned.add('file-smith');
  }
  if (NAVIGATION_TRAIL.missions.every((m) => completed.has(m.id))) {
    earned.add('trail-master');
  }

  return Array.from(earned);
}

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function updateStreak(streak: ProgressStreak, todayKey = getLocalDateKey()): ProgressStreak {
  if (streak.lastActiveDate === todayKey) {
    return streak;
  }

  if (!streak.lastActiveDate) {
    return { current: 1, lastActiveDate: todayKey };
  }

  const prev = new Date(`${streak.lastActiveDate}T00:00:00`);
  const curr = new Date(`${todayKey}T00:00:00`);
  const diffDays = Math.round((curr.getTime() - prev.getTime()) / 86_400_000);

  return {
    current: diffDays === 1 ? streak.current + 1 : 1,
    lastActiveDate: todayKey,
  };
}
