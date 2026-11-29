import type { CSSProperties } from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { AppShell } from '@/components/AppShell';
import { AwardIcon, CalendarIcon, LockIcon, UploadIcon, DownloadIcon } from '@/components/Icons';
import { ExportImportDialog } from './ExportImportDialog';
import { BADGE_IDS, getLevelInfo } from './gamification';
import { useProgress } from './ProgressContext';

export default function ProgressPage() {
  const { t } = useTranslation(['common', 'missions']);
  const { progress } = useProgress();
  const [dialogTab, setDialogTab] = useState<'export' | 'import'>('export');
  const [dialogOpen, setDialogOpen] = useState(false);

  const levelInfo = getLevelInfo(progress.xp);
  const completedCount = Object.keys(progress.completedMissions).length;

  /* Larger ring for desktop (80px) */
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - levelInfo.progressPercent / 100);

  return (
    <AppShell>
      <div className="flex flex-col gap-lg">

        {/* ── Top Summary: Level Ring + XP + Streak ── */}
        <section
          aria-labelledby="progress-title"
          className="lq-enter flex flex-wrap items-center justify-between gap-lg rounded-lg border border-border bg-surface p-lg"
          style={{ '--lq-delay': '0ms' } as CSSProperties}
        >
          <div className="flex items-center gap-lg">
            {/* Level ring — larger on all sizes */}
            <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
              <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="6"
                  className="text-border"
                />
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="text-accent transition-[stroke-dashoffset] duration-700 ease-out"
                />
              </svg>
              <span className="absolute text-label-md font-semibold text-text tabular-nums">
                {t('common:progress.levelShort', { level: levelInfo.level })}
              </span>
            </div>

            <div className="flex flex-col gap-xs">
              <div className="flex flex-wrap items-center gap-md">
                <h1 id="progress-title" className="text-headline-lg font-semibold text-text">
                  {t('common:progress.title')}
                </h1>
                {/* XP badge */}
                <span
                  role="status"
                  className="inline-flex items-center gap-xs rounded-full bg-accent px-md py-xs text-label-md font-semibold text-on-accent tabular-nums"
                >
                  {progress.xp} XP
                </span>
              </div>
              <p className="text-body-md text-text-muted tabular-nums">
                {t('common:progress.xpToNext', {
                  xp: levelInfo.nextLevelXp - levelInfo.currentLevelXp,
                  nextLevel: levelInfo.level + 1,
                })}
              </p>
            </div>
          </div>

          {/* Streak */}
          <div className="flex items-center gap-md rounded-md border border-border bg-background px-md py-sm">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-raised text-accent">
              <CalendarIcon className="h-5 w-5" />
            </span>
            <div className="flex flex-col">
              <span className="text-label-md font-semibold text-text tabular-nums">
                {t('common:progress.streakTitle', { count: progress.streak.current })}
              </span>
              <span className="text-body-md text-text-muted">
                {t('common:progress.streakSub')}
              </span>
            </div>
          </div>
        </section>

        {/* ── Empty state ── */}
        {completedCount === 0 && (
          <section
            className="lq-enter rounded-lg border border-border bg-surface p-md text-center"
            style={{ '--lq-delay': '35ms' } as CSSProperties}
          >
            <h2 className="text-headline-md font-semibold text-text">
              {t('common:progress.emptyTitle')}
            </h2>
            <p className="mt-xs text-body-md text-text-muted">{t('common:progress.emptyBody')}</p>
            <div className="mt-md">
              <Link
                to="/learn/navigation-and-files/where-am-i"
                className="lq-pressable inline-flex min-h-[48px] items-center justify-center rounded-md bg-primary px-md text-label-md font-semibold text-on-primary hover:bg-on-primary-container"
              >
                {t('common:progress.emptyCta')}
              </Link>
            </div>
          </section>
        )}

        {/* ── Two-column body: Badges (8 cols) + Saved on device (4 cols) ── */}
        <div
          className="lq-enter grid grid-cols-1 items-start gap-lg lg:grid-cols-12"
          style={{ '--lq-delay': '55ms' } as CSSProperties}
        >
          {/* Badges — 8 cols */}
          <section aria-labelledby="badges-heading" className="flex flex-col gap-md lg:col-span-8">
            <div className="flex items-center justify-between gap-sm">
              <h2 id="badges-heading" className="text-headline-md font-semibold text-text">
                {t('common:progress.badgesTitle')}
              </h2>
              <span className="text-label-md text-text-muted tabular-nums">
                {progress.badges.length} / {BADGE_IDS.length}
              </span>
            </div>

            {/* Horizontal badge cards (icon-left) */}
            <div className="grid grid-cols-1 gap-md sm:grid-cols-2">
              {BADGE_IDS.map((badgeId) => {
                const earned = progress.badges.includes(badgeId);
                return (
                  <article
                    key={badgeId}
                    aria-disabled={!earned}
                    className={`lq-card-interactive flex items-start gap-md rounded-lg border border-border bg-surface p-md ${
                      earned ? '' : 'opacity-65'
                    }`}
                  >
                    <span
                      className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-border bg-surface-raised ${
                        earned ? 'text-accent' : 'text-text-muted'
                      }`}
                    >
                      {earned ? (
                        <AwardIcon className="h-6 w-6" />
                      ) : (
                        <LockIcon className="h-6 w-6" />
                      )}
                    </span>
                    <div className="flex flex-col gap-xs">
                      <h3 className="text-label-md font-semibold text-text">
                        {t(`missions:badges.${badgeId}.title`)}
                      </h3>
                      <p className="text-body-md text-text-muted">
                        {t(`missions:badges.${badgeId}.description`)}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Saved on device — 4 cols */}
          <aside
            aria-labelledby="saved-heading"
            className="flex flex-col gap-md rounded-lg border border-border bg-surface p-lg lg:col-span-4"
          >
            <div className="flex items-start gap-sm">
              {/* offline_pin-equivalent: use primary colored dot + text */}
              <span className="mt-xs inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary">
                <svg viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5" aria-hidden="true">
                  <path fillRule="evenodd" d="M10 1a9 9 0 100 18A9 9 0 0010 1zm3.707 7.707a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </span>
              <div className="flex flex-col gap-xs">
                <h2 id="saved-heading" className="text-headline-md font-semibold text-text">
                  {t('common:progress.localCardTitle')}
                </h2>
                <p className="text-pretty text-body-md text-text-muted">
                  {t('common:progress.localCardBody')}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-sm pt-xs">
              <button
                type="button"
                onClick={() => { setDialogTab('export'); setDialogOpen(true); }}
                className="lq-pressable inline-flex w-full min-h-[48px] items-center justify-center gap-sm rounded-md bg-primary px-md text-label-md font-semibold text-on-primary hover:bg-on-primary-container"
              >
                <UploadIcon className="h-5 w-5" />
                <span>{t('common:progress.exportBtn')}</span>
              </button>
              <button
                type="button"
                onClick={() => { setDialogTab('import'); setDialogOpen(true); }}
                className="lq-pressable inline-flex w-full min-h-[44px] items-center justify-center gap-sm rounded-md border border-border bg-surface-raised px-md text-label-md font-semibold text-text hover:bg-background"
              >
                <DownloadIcon className="h-5 w-5" />
                <span>{t('common:progress.importBtn')}</span>
              </button>
            </div>
          </aside>
        </div>
      </div>

      <ExportImportDialog
        open={dialogOpen}
        initialTab={dialogTab}
        onClose={() => setDialogOpen(false)}
      />
    </AppShell>
  );
}
