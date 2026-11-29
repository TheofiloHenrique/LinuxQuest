import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { computeEarnedBadges, updateStreak } from './gamification';
import { createDefaultProgress } from './migrations';
import { clearProgress, loadProgress, saveProgress } from './storage';
import type { ProgressData, ProgressSettings } from './types';

interface MissionCompletionResult {
  xpGained: number;
  newBadges: string[];
  alreadyCompleted: boolean;
}

interface ProgressContextValue {
  progress: ProgressData;
  isLoaded: boolean;
  storageAvailable: boolean;
  completeMission: (missionId: string, xp: number, hintsUsed: number) => MissionCompletionResult;
  updateSettings: (partial: Partial<ProgressSettings>) => void;
  replaceProgress: (next: ProgressData) => void;
  resetAllProgress: () => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<ProgressData>(() => createDefaultProgress());
  const [isLoaded, setIsLoaded] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(true);

  useEffect(() => {
    let active = true;
    void loadProgress().then(({ data, storageAvailable: available }) => {
      if (!active) return;
      setProgress(data);
      setStorageAvailable(available);
      setIsLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.reduceEffects = progress.settings.reduceEffects
      ? 'true'
      : 'false';
  }, [progress.settings.reduceEffects]);

  const persist = useCallback((next: ProgressData) => {
    void saveProgress(next).then((ok) => {
      if (!ok) setStorageAvailable(false);
    });
  }, []);

  const completeMission = useCallback(
    (missionId: string, xp: number, hintsUsed: number): MissionCompletionResult => {
      const now = new Date().toISOString();
      const alreadyCompleted = Boolean(progress.completedMissions[missionId]);
      const xpGained = alreadyCompleted ? 0 : xp;

      const draft: ProgressData = {
        ...progress,
        updatedAt: now,
        xp: progress.xp + xpGained,
        completedMissions: {
          ...progress.completedMissions,
          [missionId]: progress.completedMissions[missionId] ?? {
            completedAt: now,
            hintsUsed,
          },
        },
        streak: updateStreak(progress.streak),
      };

      const nextBadges = computeEarnedBadges(draft);
      const newBadges = nextBadges.filter((b) => !progress.badges.includes(b));
      const next: ProgressData = { ...draft, badges: nextBadges };

      setProgress(next);
      persist(next);

      return { xpGained, newBadges, alreadyCompleted };
    },
    [persist, progress],
  );

  const updateSettings = useCallback(
    (partial: Partial<ProgressSettings>) => {
      setProgress((prev) => {
        const next: ProgressData = {
          ...prev,
          updatedAt: new Date().toISOString(),
          settings: { ...prev.settings, ...partial },
        };
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const replaceProgress = useCallback(
    (next: ProgressData) => {
      const updated: ProgressData = {
        ...next,
        updatedAt: new Date().toISOString(),
      };
      setProgress(updated);
      persist(updated);
    },
    [persist],
  );

  const resetAllProgress = useCallback(() => {
    const fresh = createDefaultProgress();
    setProgress(fresh);
    void clearProgress().then(() => persist(fresh));
  }, [persist]);

  return (
    <ProgressContext.Provider
      value={{
        progress,
        isLoaded,
        storageAvailable,
        completeMission,
        updateSettings,
        replaceProgress,
        resetAllProgress,
      }}
    >
      {children}
    </ProgressContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) {
    throw new Error('useProgress must be used within a ProgressProvider.');
  }
  return ctx;
}
