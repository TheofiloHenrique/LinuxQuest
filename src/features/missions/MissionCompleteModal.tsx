import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { AwardIcon, ChevronRightIcon } from '@/components/Icons';
import { CheckDraw } from '@/components/motion/CheckDraw';
import { ProgressRing } from '@/components/motion/ProgressRing';
import { stagger } from '@/components/motion/stagger';
import { useCountUp } from '@/components/motion/useCountUp'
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
  const prevInfo = getLevelInfo(progress.xp - xpGained);
  // On level-up the previous % would be higher than the new one; restart from 0 instead.
  const ringFrom = prevInfo.level === levelInfo.level ? prevInfo.progressPercent : 0;

  const xpShown = useCountUp(xpGained, 700, open && !alreadyCompleted);

  const primaryLink =
    'lq-pressable inline-flex min-h-[48px] w-full items-center justify-center gap-sm rounded-md bg-primary px-md text-label-md font-semibold text-on-primary hover:bg-on-primary-container';

  return (
    <ResponsiveSheet
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title={t('common:mission.completeTitle')}
      closeLabel={t('exportImport.close')}
      hideHeader
    >
      <div className="flex flex-col gap-md">
        <div
          style={stagger(0, 60)}
          className="lq-enter flex items-center justify-between gap-sm rounded-md bg-primary-container p-md text-on-primary-container"
        >
          <div className="flex min-w-0 items-center gap-sm">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary">
              <CheckDraw done className="h-5 w-5" />
            </span>
            <h2 className="text-headline-md font-semibold">{t('common:mission.completeTitle')}</h2>
          </div>
          <span className="shrink-0 rounded-full bg-accent px-3 py-1 text-label-md font-semibold text-on-accent tabular-nums">
            {alreadyCompleted
              ? t('common:mission.alreadyCompletedXp')
              : t('common:mission.xpEarned', { xp: xpShown })}
          </span>
        </div>

        <p style={stagger(1, 60)} className="lq-enter text-body-md text-text">
          {t(`missions:items.${missionId}.success`)}
        </p>

        <div
          style={stagger(2, 60)}
          className="lq-enter flex items-center gap-md rounded-md bg-surface-raised/50 p-md"
        >
          <ProgressRing
            value={levelInfo.progressPercent}
            from={ringFrom}
            size={56}
            stroke={5}
            label={t('common:progress.levelShort', { level: levelInfo.level })}
          />
          <div className="min-w-0 flex-1">
            <div className="text-label-md text-text">
              {t('common:learn.levelLabel', { level: levelInfo.level })}
            </div>
            <div className="text-label-md text-text-muted tabular-nums">
              {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP
            </div>
          </div>
        </div>

        {newBadges.length > 0 && (
          <div className="flex flex-col gap-sm">
            <span style={stagger(3, 60)} className="lq-enter text-label-md font-semibold text-accent">
              {t('common:mission.newBadge')}
            </span>
            {newBadges.map((badgeId, i) => (
              <div
                key={badgeId}
                style={stagger(i, 260)}
                className="lq-pop flex items-center gap-sm rounded-md border border-accent/40 bg-background p-sm"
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

        <div style={stagger(4, 60)} className="lq-enter flex flex-wrap items-center gap-sm">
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

        <div style={stagger(5, 60)} className="lq-enter mt-xs flex flex-col gap-sm">
          {nextMissionUrl ? (
            <Link to={nextMissionUrl} onClick={onClose} className={primaryLink}>
              <span>{t('common:mission.nextMission')}</span>
              <ChevronRightIcon className="h-4 w-4" />
            </Link>
          ) : (
            <Link to="/learn" onClick={onClose} className={primaryLink}>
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