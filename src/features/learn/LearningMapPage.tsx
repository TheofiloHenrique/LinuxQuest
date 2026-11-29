import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { AppShell } from '@/components/AppShell';
import { CheckIcon, ChevronRightIcon, LockIcon, TerminalIcon } from '@/components/Icons';
import { ALL_TRAILS, NAVIGATION_TRAIL } from '@/content/missions/navigation-and-files';
import { getLevelInfo } from '@/features/progress/gamification';
import { useProgress } from '@/features/progress/ProgressContext';

export default function LearningMapPage() {
  const { t } = useTranslation(['common', 'missions']);
  const { progress } = useProgress();

  const levelInfo = getLevelInfo(progress.xp);
  const completedMap = progress.completedMissions;
  const completedCount = Object.keys(completedMap).length;
  const firstMission = NAVIGATION_TRAIL.missions[0];

  const nextAvailableMission = NAVIGATION_TRAIL.missions.find(
    (mission) => !completedMap[mission.id],
  );
  const allTrailDone =
    NAVIGATION_TRAIL.missions.length > 0 &&
    NAVIGATION_TRAIL.missions.every((m) => Boolean(completedMap[m.id]));

  const unlockedTrails = ALL_TRAILS.filter((trail) => !trail.locked);
  const lockedTrails = ALL_TRAILS.filter((trail) => trail.locked);

  return (
    <AppShell>
      <div className="flex flex-col gap-lg">
        {/* Hero / Command Deck Header */}
        <section
          aria-labelledby="learn-heading"
          style={{ '--lq-delay': '0ms' } as CSSProperties}
          className="lq-enter rounded-lg border border-border bg-surface p-md lg:p-lg"
        >
          <div className="flex flex-wrap items-center justify-between gap-md">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-sm">
                <h1 id="learn-heading" className="text-headline-md font-semibold text-text lg:text-headline-lg">
                  {t('common:learn.title')}
                </h1>
                <span className="inline-flex items-center rounded-full bg-accent px-3 py-1 text-label-md font-semibold text-on-accent tabular-nums">
                  {t('common:learn.xpTotal', { xp: progress.xp })}
                </span>
              </div>
              <p className="mt-xs text-body-md text-text-muted tabular-nums">
                {t('common:learn.levelLabel', { level: levelInfo.level })} ·{' '}
                {t('common:learn.xpToNext', {
                  xp: levelInfo.nextLevelXp - levelInfo.currentLevelXp,
                  nextLevel: levelInfo.level + 1,
                })}
              </p>
            </div>

            {completedCount === 0 && firstMission ? (
              <Link
                to={`/learn/${firstMission.trail}/${firstMission.id}`}
                className="lq-pressable inline-flex min-h-[48px] w-full items-center justify-center gap-sm rounded-md bg-primary px-lg py-sm text-label-md font-semibold text-on-primary hover:bg-on-primary-container sm:w-auto"
              >
                <TerminalIcon className="h-4 w-4 shrink-0" />
                <span>{t('common:learn.startFirst')}</span>
                <ChevronRightIcon className="h-4 w-4 shrink-0" />
              </Link>
            ) : nextAvailableMission ? (
              <Link
                to={`/learn/${nextAvailableMission.trail}/${nextAvailableMission.id}`}
                className="lq-pressable inline-flex min-h-[48px] w-full items-center justify-center gap-sm rounded-md bg-primary px-lg py-sm text-label-md font-semibold text-on-primary hover:bg-on-primary-container sm:w-auto"
              >
                <TerminalIcon className="h-4 w-4 shrink-0" />
                <span>
                  {t('common:learn.continueNext', {
                    title: t(`missions:items.${nextAvailableMission.id}.title`),
                  })}
                </span>
                <ChevronRightIcon className="h-4 w-4 shrink-0" />
              </Link>
            ) : (
              <Link
                to="/sandbox"
                className="lq-pressable inline-flex min-h-[48px] w-full items-center justify-center gap-sm rounded-md bg-primary px-lg py-sm text-label-md font-semibold text-on-primary hover:bg-on-primary-container sm:w-auto"
              >
                <TerminalIcon className="h-4 w-4 shrink-0" />
                <span>{t('common:nav.sandbox')}</span>
                <ChevronRightIcon className="h-4 w-4 shrink-0" />
              </Link>
            )}
          </div>

          <div
            role="progressbar"
            aria-valuenow={levelInfo.progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={t('common:learn.levelLabel', { level: levelInfo.level })}
            className="mt-md h-2.5 w-full overflow-hidden rounded-full border border-border bg-background"
          >
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-300"
              style={{ width: `${levelInfo.progressPercent}%` }}
            />
          </div>
        </section>

        {/* Empty-state or Trail-complete callout */}
        {completedCount === 0 && (
          <section
            style={{ '--lq-delay': '35ms' } as CSSProperties}
            className="lq-enter rounded-lg border border-primary/50 bg-surface p-md"
          >
            <h2 className="text-headline-md font-semibold text-text">
              {t('common:learn.emptyTitle')}
            </h2>
            <p className="mt-xs text-body-md text-text-muted">{t('common:learn.emptySubtitle')}</p>
          </section>
        )}

        {allTrailDone && (
          <section
            style={{ '--lq-delay': '35ms' } as CSSProperties}
            className="lq-enter rounded-lg border border-primary-container bg-primary-container/25 p-md text-on-primary-container"
          >
            <h2 className="text-headline-md font-semibold">
              {t('common:learn.allCompletedTitle')}
            </h2>
            <p className="mt-xs text-body-md">{t('common:learn.allCompletedSubtitle')}</p>
          </section>
        )}

        {/* Two-column body on Desktop: Active Trail (8 cols) + Upcoming Trails (4 cols) */}
        <div className="grid grid-cols-1 items-start gap-lg lg:grid-cols-12">
          <div
            style={{ '--lq-delay': '55ms' } as CSSProperties}
            className="lq-enter flex flex-col gap-md lg:col-span-8"
          >
            {unlockedTrails.map((trail) => {
              const trailDone = trail.missions.filter((m) => Boolean(completedMap[m.id])).length;

              return (
                <section
                  key={trail.id}
                  className="rounded-lg border border-border bg-surface p-md lg:p-lg"
                >
                  <header className="flex flex-wrap items-start justify-between gap-sm border-b border-border pb-md">
                    <div className="min-w-0 flex-1">
                      <h2 className="text-headline-md font-semibold text-text">
                        {t(`missions:trails.${trail.id}.title`)}
                      </h2>
                      <p className="mt-xs text-body-md text-text-muted">
                        {t(`missions:trails.${trail.id}.description`)}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full border border-border bg-surface-raised px-3 py-1 text-label-md text-text tabular-nums">
                      {t('common:learn.trailProgress', {
                        done: trailDone,
                        total: trail.missions.length,
                      })}
                    </span>
                  </header>

                  <ol className="relative mt-md flex flex-col gap-sm">
                    {trail.missions.map((mission, index) => {
                      const isCompleted = Boolean(completedMap[mission.id]);
                      const prevMission = index > 0 ? trail.missions[index - 1] : undefined;
                      const isAvailable =
                        isCompleted ||
                        index === 0 ||
                        (prevMission ? Boolean(completedMap[prevMission.id]) : false);
                      const isCurrentTarget =
                        !isCompleted && isAvailable && nextAvailableMission?.id === mission.id;

                      const title = t(`missions:items.${mission.id}.title`);

                      if (!isAvailable) {
                        return (
                          <li
                            key={mission.id}
                            aria-disabled="true"
                            className="flex min-h-[60px] items-center justify-between gap-sm rounded-md border border-border bg-background/50 px-md py-sm opacity-60"
                          >
                            <div className="flex min-w-0 items-center gap-sm">
                              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-surface-raised text-text-muted">
                                <LockIcon className="h-4 w-4" />
                              </span>
                              <div className="min-w-0">
                                <span className="block truncate text-label-md font-semibold text-text-muted">
                                  {title}
                                </span>
                                <span className="font-mono text-xs text-text-muted">
                                  {mission.commands.join(' · ')}
                                </span>
                              </div>
                            </div>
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
                            className={`lq-card-interactive group flex min-h-[64px] items-center justify-between gap-sm rounded-md border px-md py-sm ${
                              isCurrentTarget
                                ? 'border-primary bg-surface-raised/60 hover:bg-surface-raised'
                                : isCompleted
                                  ? 'border-primary-container bg-background hover:border-primary/50 hover:bg-surface-raised/60'
                                  : 'border-border bg-background hover:border-info/50 hover:bg-surface-raised/60'
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-sm">
                              <span
                                className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                                  isCompleted
                                    ? 'bg-primary text-on-primary'
                                    : isCurrentTarget
                                      ? 'border-2 border-primary bg-primary-container/40 text-primary'
                                      : 'border border-border bg-surface-raised text-text'
                                }`}
                              >
                                {isCompleted ? (
                                  <CheckIcon className="h-4 w-4" />
                                ) : (
                                  <span className="font-mono text-xs font-bold tabular-nums">
                                    {mission.order}
                                  </span>
                                )}
                              </span>
                              <div className="min-w-0">
                                <span className="block text-label-md font-semibold text-text">
                                  {title}
                                </span>
                                <span className="mt-0.5 flex flex-wrap items-center gap-xs font-mono text-xs text-text-muted">
                                  <span className="text-primary">{mission.commands.join(' · ')}</span>
                                  <span>·</span>
                                  <span className="tabular-nums">+{mission.xp} XP</span>
                                </span>
                              </div>
                            </div>

                            <div
                              className={`flex shrink-0 items-center gap-xs text-label-md ${
                                isCompleted ? 'text-primary' : 'text-info'
                              }`}
                            >
                              <span className="hidden sm:inline">
                                {isCompleted
                                  ? t('common:learn.statusCompleted')
                                  : t('common:learn.statusAvailable')}
                              </span>
                              <ChevronRightIcon className="h-4 w-4" />
                            </div>
                          </Link>
                        </li>
                      );
                    })}
                  </ol>
                </section>
              );
            })}
          </div>

          {/* Right Column: Upcoming Locked Trails */}
          <aside
            style={{ '--lq-delay': '85ms' } as CSSProperties}
            className="lq-enter flex flex-col gap-md lg:col-span-4"
          >
            {lockedTrails.map((trail) => (
              <section
                key={trail.id}
                aria-disabled="true"
                className="rounded-lg border border-border bg-surface/65 p-md opacity-75"
              >
                <div className="flex items-start justify-between gap-sm">
                  <div className="flex items-start gap-sm">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-surface-raised text-text-muted">
                      <LockIcon className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 className="text-headline-md font-semibold text-text">
                        {t(`missions:trails.${trail.id}.title`)}
                      </h2>
                      <p className="mt-xs text-body-md text-text-muted">
                        {t(`missions:trails.${trail.id}.description`)}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="mt-md">
                  <span className="inline-flex rounded-full border border-border bg-surface-raised px-3 py-1 text-label-md text-text-muted">
                    {t('common:learn.lockedTrail')}
                  </span>
                </div>
              </section>
            ))}
          </aside>
        </div>
      </div>
    </AppShell>
  );
}
