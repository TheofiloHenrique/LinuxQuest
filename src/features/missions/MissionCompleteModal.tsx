import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { AwardIcon, CheckIcon, ChevronRightIcon } from '@/components/Icons';
import { ResponsiveSheet } from '@/components/ResponsiveSheet';
import { getLevelInfo } from '@/features/progress/gamification';
import { useProgress } from '@/features/progress/ProgressContext';

interface MissionCompleteModalProps {
  open: boolean;
  missionId: string;
  commands: string[];
  xpGained: number;
  alreadyCompleted: boolean;
  newBadges: string[];
  nextMissionUrl: string | null;
  onClose: () => void;
}

export function MissionCompleteModal({
  open,
  missionId,
  commands,
  xpGained,
  alreadyCompleted,
  newBadges,
  nextMissionUrl,
  onClose,
}: MissionCompleteModalProps) {
  const { t } = useTranslation(['common', 'missions']);
  const { progress } = useProgress();
  const levelInfo = getLevelInfo(progress.xp);

  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - levelInfo.progressPercent / 100);

  return (
    <ResponsiveSheet
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title={t('common:mission.completeTitle')}
      closeLabel={t('common:exportImport.close')}
      hideHeader
    >
      <div className="flex flex-col gap-md">
        <div className="flex items-center justify-between gap-sm rounded-md bg-primary-container p-md text-on-primary-container">
          <div className="flex min-w-0 items-center gap-sm">
            <CheckIcon className="h-6 w-6 shrink-0" />
            <h2 className="text-headline-md font-semibold">{t('common:mission.completeTitle')}</h2>
          </div>
          <span className="shrink-0 rounded-full bg-accent px-3 py-1 text-label-md font-semibold text-on-accent tabular-nums">
            {alreadyCompleted
              ? t('common:mission.alreadyCompletedXp')
              : t('common:mission.xpEarned', { xp: xpGained })}
          </span>
        </div>

        <p className="text-body-md text-text">{t(`missions:items.${missionId}.success`)}</p>

        <div className="flex items-center gap-md rounded-md border border-border bg-background p-md">
          <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
            <svg className="h-14 w-14 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
              <circle
                cx="28"
                cy="28"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="5"
                className="text-border"
              />
              <circle
                cx="28"
                cy="28"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="text-accent transition-[stroke-dashoffset] duration-300"
              />
            </svg>
            <span className="absolute text-label-md font-semibold text-text tabular-nums">
              {t('common:progress.levelShort', { level: levelInfo.level })}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-sm text-label-md">
              <span className="text-text">
                {t('common:learn.levelLabel', { level: levelInfo.level })}
              </span>
              <span className="text-text-muted tabular-nums">
                {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP
              </span>
            </div>
            <div className="mt-sm h-2 w-full overflow-hidden rounded-full bg-surface-raised">
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-300"
                style={{ width: `${levelInfo.progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {newBadges.length > 0 && (
          <div className="flex flex-col gap-sm">
            <span className="text-label-md font-semibold text-accent">
              {t('common:mission.newBadge')}
            </span>
            {newBadges.map((badgeId) => (
              <div
                key={badgeId}
                className="flex items-center gap-sm rounded-md border border-border bg-background p-sm"
              >
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-raised text-accent">
                  <AwardIcon className="h-5 w-5" />
                </span>
                <div>
                  <div className="text-label-md font-semibold text-text">
                    {t(`missions:badges.${badgeId}.title`)}
                  </div>
                  <div className="text-sm text-text-muted">
                    {t(`missions:badges.${badgeId}.description`)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-sm">
          <span className="text-label-md text-text-muted">
            {t('common:mission.whatYouLearned')}:
          </span>
          {commands.map((cmd) => (
            <code
              key={cmd}
              className="rounded-sm bg-surface-raised px-sm py-xs font-mono text-code text-primary"
            >
              {cmd}
            </code>
          ))}
        </div>

        <div className="mt-xs flex flex-col gap-sm">
          {nextMissionUrl ? (
            <Link
              to={nextMissionUrl}
              onClick={onClose}
              className="lq-pressable inline-flex min-h-[48px] w-full items-center justify-center gap-sm rounded-md bg-primary px-md text-label-md font-semibold text-on-primary hover:bg-on-primary-container"
            >
              <span>{t('common:mission.nextMission')}</span>
              <ChevronRightIcon className="h-4 w-4" />
            </Link>
          ) : (
            <Link
              to="/learn"
              onClick={onClose}
              className="lq-pressable inline-flex min-h-[48px] w-full items-center justify-center gap-sm rounded-md bg-primary px-md text-label-md font-semibold text-on-primary hover:bg-on-primary-container"
            >
              <span>{t('common:mission.trailCompleted')}</span>
            </Link>
          )}

          <Link
            to="/learn"
            onClick={onClose}
            className="lq-pressable inline-flex min-h-[44px] w-full items-center justify-center rounded-md border border-border bg-surface-raised px-md text-label-md font-semibold text-text hover:bg-background"
          >
            {t('common:nav.backToMap')}
          </Link>
        </div>
      </div>
    </ResponsiveSheet>
  );
}
