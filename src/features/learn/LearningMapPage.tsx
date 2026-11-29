import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { AppShell } from '@/components/AppShell';
import { CheckIcon, ChevronRightIcon, LockIcon, TerminalIcon } from '@/components/Icons';
import { ProgressRing } from '@/components/motion/ProgressRing';
import { stagger } from '@/components/motion/stagger';
import { ALL_TRAILS, NAVIGATION_TRAIL } from '@/content/missions/navigation-and-files';
import { getLevelInfo } from '@/features/progress/gamification';
import { useProgress } from '@/features/progress/ProgressContext';

export default function LearningMapPage() {
  const { t } = useTranslation(['common', 'missions']);
  const { progress } = useProgress();

  const levelInfo = getLevelInfo(progress.xp);
  const completedMap = progress.completedMissions;
  const completedCount = Object.keys(completedMap).length;

  const nextMission = NAVIGATION_TRAIL.missions.find((m) => !completedMap[m.id]);
  const allTrailDone = NAVIGATION_TRAIL.missions.length > 0 && !nextMission;

  const cta = nextMission
    ? {
        to: `/learn/${nextMission.trail}/${nextMission.id}`,
        label:
          completedCount === 0
            ? t('common:learn.startFirst')
            : t('common:learn.continueNext', {
                title: t(`missions:items.${nextMission.id}.title`),
              }),
      }
    : { to: '/sandbox', label: t('common:nav.sandbox') };

  const callout =
    completedCount === 0
      ? { title: t('common:learn.emptyTitle'), body: t('common:learn.emptySubtitle') }
      : allTrailDone
        ? { title: t('common:learn.allCompletedTitle'), body: t('common:learn.allCompletedSubtitle') }
        : null;

  const unlockedTrails = ALL_TRAILS.filter((trail) => !trail.locked);
  const lockedTrails = ALL_TRAILS.filter((trail) => trail.locked);

  return (
    <AppShell>
      <div className="flex flex-col gap-lg">
        {/* Hero: status + the ONE primary action */}
        <section
          aria-labelledby="learn-heading"
          style={stagger(0)}
          className="lq-enter lq-glow flex flex-col gap-md rounded-lg border border-border bg-surface p-md lg:p-lg"
        >
          <div className="flex items-center justify-between gap-md">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-sm">
                <h1
                  id="learn-heading"
                  className="text-headline-md font-semibold text-text lg:text-headline-lg"
                >
                  {t('common:learn.title')}
                </h1>
                <span className="inline-flex items-center rounded-full bg-accent px-3 py-1 text-label-md font-semibold text-on-accent tabular-nums">
                  {t('common:learn.xpTotal', { xp: progress.xp })}
                </span>
              </div>
              <p className="mt-xs text-body-md text-text-muted tabular-nums">
                {t('common:learn.xpToNext', {
                  xp: levelInfo.nextLevelXp - levelInfo.currentLevelXp,
                  nextLevel: levelInfo.level + 1,
                })}
              </p>
            </div>
            <ProgressRing
              value={levelInfo.progressPercent}
              size={68}
              stroke={6}
              label={t('common:progress.levelShort', { level: levelInfo.level })}
            />
          </div>

          {callout && (
            <div>
              <h2 className="text-label-md font-semibold text-text">{callout.title}</h2>
              <p className="mt-xs text-body-md text-text-muted">{callout.body}</p>
            </div>
          )}

          <Link
            to={cta.to}
            className="lq-pressable inline-flex min-h-[48px] w-full items-center justify-center gap-sm rounded-md bg-primary px-lg py-sm text-label-md font-semibold text-on-primary hover:bg-on-primary-container sm:w-auto sm:self-start"
          >
            <TerminalIcon className="h-4 w-4 shrink-0" />
            <span className="truncate">{cta.label}</span>
            <ChevronRightIcon className="h-4 w-4 shrink-0" />
          </Link>
        </section>

        <div className="grid grid-cols-1 items-start gap-lg lg:grid-cols-12">
          {/* Active trails as a vertical path */}
          <div className="flex flex-col gap-lg lg:col-span-8">
            {unlockedTrails.map((trail, trailIdx) => {
              const done = trail.missions.filter((m) => completedMap[m.id]).length;
              const fill =
                trail.missions.length > 1 ? Math.min(1, done / (trail.missions.length - 1)) : 0;

              return (
                <section key={trail.id} style={stagger(1 + trailIdx)} className="lq-enter">
                  <header className="mb-md flex flex-wrap items-end justify-between gap-sm">
                    <div className="min-w-0 flex-1">
                      <h2 className="text-headline-md font-semibold text-text">
                        {t(`missions:trails.${trail.id}.title`)}
                      </h2>
                      <p className="mt-xs text-body-md text-text-muted">
                        {t(`missions:trails.${trail.id}.description`)}
                      </p>
                    </div>
                    <span className="shrink-0 text-label-md text-text-muted tabular-nums">
                      {t('common:learn.trailProgress', { done, total: trail.missions.length })}
                    </span>
                  </header>

                  <ol className="relative flex flex-col gap-xs">
                    {/* track + fill (fill uses transform only) */}
                    <span aria-hidden="true" className="absolute top-8 bottom-8 left-7 w-px bg-border" />
                    <span
                      aria-hidden="true"
                      className="lq-line-fill absolute top-8 bottom-8 left-7 w-px bg-primary"
                      style={{ transform: `scaleY(${fill})` }}
                    />

                    {trail.missions.map((mission, index) => {
                      const isCompleted = Boolean(completedMap[mission.id]);
                      const prev = index > 0 ? trail.missions[index - 1] : undefined;
                      const isAvailable =
                        isCompleted || index === 0 || (prev ? Boolean(completedMap[prev.id]) : false);
                      const isCurrent = !isCompleted && isAvailable && nextMission?.id === mission.id;
                      const title = t(`missions:items.${mission.id}.title`);

                      const node = (
                        <span
                          className={`relative z-10 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors duration-200 ${
                            isCompleted
                              ? 'border-primary bg-primary text-on-primary'
                              : isCurrent
                                ? 'border-primary bg-background text-primary ring-4 ring-primary/15'
                                : isAvailable
                                  ? 'border-border bg-surface text-text'
                                  : 'border-border bg-background text-text-muted'
                          }`}
                        >
                          {isCompleted ? (
                            <CheckIcon className="h-4 w-4" />
                          ) : !isAvailable ? (
                            <LockIcon className="h-4 w-4" />
                          ) : (
                            <span className="font-mono text-xs font-bold tabular-nums">
                              {mission.order}
                            </span>
                          )}
                        </span>
                      );

                      const text = (
                        <div className="min-w-0 flex-1">
                          <span
                            className={`block truncate text-label-md font-semibold ${
                              isAvailable ? 'text-text' : 'text-text-muted'
                            }`}
                          >
                            {title}
                          </span>
                          <span className="mt-0.5 flex flex-wrap items-center gap-xs font-mono text-xs text-text-muted">
                            <span className={isAvailable ? 'text-primary' : ''}>
                              {mission.commands.join(' · ')}
                            </span>
                            <span>·</span>
                            <span className="tabular-nums">+{mission.xp} XP</span>
                          </span>
                        </div>
                      );

                      if (!isAvailable) {
                        return (
                          <li
                            key={mission.id}
                            aria-disabled="true"
                            className="flex min-h-[64px] items-center gap-md px-sm opacity-60"
                          >
                            {node}
                            {text}
                            <span className="shrink-0 text-xs font-semibold text-text-muted">
                              {t('common:learn.statusLocked')}
                            </span>
                          </li>
                        );
                      }

                      return (
                        <li key={mission.id}>
                          <Link
                            to={`/learn/${mission.trail}/${mission.id}`}
                            className={`lq-card-interactive group flex min-h-[64px] items-center gap-md rounded-md px-sm py-sm hover:bg-surface ${
                              isCurrent ? 'bg-surface' : ''
                            }`}
                          >
                            {node}
                            {text}
                            <span
                              className={`flex shrink-0 items-center gap-xs text-label-md ${
                                isCompleted ? 'text-primary' : 'text-info'
                              }`}
                            >
                              <span className="hidden sm:inline">
                                {isCompleted
                                  ? t('common:learn.statusCompleted')
                                  : t('common:learn.statusAvailable')}
                              </span>
                              <ChevronRightIcon className="h-4 w-4 transition-transform duration-150 ease-out group-hover:translate-x-0.5" />
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ol>
                </section>
              );
            })}
          </div>

          {/* Upcoming trails: slim rows, no heavy cards */}
          <aside style={stagger(3)} className="lq-enter flex flex-col gap-sm lg:col-span-4">
            {lockedTrails.map((trail) => (
              <section
                key={trail.id}
                aria-disabled="true"
                className="flex items-start gap-sm rounded-md border border-dashed border-border p-md opacity-70"
              >
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-raised text-text-muted">
                  <LockIcon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-xs">
                    <h2 className="text-label-md font-semibold text-text">
                      {t(`missions:trails.${trail.id}.title`)}
                    </h2>
                    <span className="text-xs text-text-muted">{t('common:learn.lockedTrail')}</span>
                  </div>
                  <p className="mt-xs text-sm text-text-muted">
                    {t(`missions:trails.${trail.id}.description`)}
                  </p>
                </div>
              </section>
            ))}
          </aside>
        </div>
      </div>
    </AppShell>
  );
}