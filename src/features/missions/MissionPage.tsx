import { useCallback, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import {
  ArrowLeftIcon,
  CheckIcon,
  ExternalLinkIcon,
  HelpIcon,
  InfoIcon,
} from '@/components/Icons';
import { ResponsiveSheet } from '@/components/ResponsiveSheet';
import { SideDrawer } from '@/components/SideDrawer';
import { getMissionByIds, getTrailById } from '@/content/missions/navigation-and-files';
import { useProgress } from '@/features/progress/ProgressContext';
import { createMvpRegistry, executeLine, type TerminalCtx } from '@/features/terminal';
import { CheatSheet } from '@/features/terminal/ui/CheatSheet';
import { formatPrompt } from '@/features/terminal/ui/prompt';
import { TerminalView, type TerminalEntry } from '@/features/terminal/ui/TerminalView';
import { MissionCompleteModal } from './MissionCompleteModal';
import { detectWhyError, evaluateMission, type WhyErrorInfo } from './validator';

export default function MissionPage() {
  const { trailId = 'navigation-and-files', missionId = '' } = useParams();
  const { t } = useTranslation(['common', 'missions']);
  const { progress, completeMission } = useProgress();

  const mission = getMissionByIds(trailId, missionId);
  const trail = getTrailById(trailId);

  if (!mission || !trail) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-md px-md text-center">
        <h1 className="text-headline-md font-semibold text-text">{t('common:learn.title')}</h1>
        <Link
          to="/learn"
          className="inline-flex min-h-[48px] items-center justify-center rounded-md bg-primary px-md text-label-md font-semibold text-on-primary"
        >
          {t('common:nav.backToMap')}
        </Link>
      </main>
    );
  }

  return (
    <MissionWorkspace
      key={`${trail.id}/${mission.id}`}
      mission={mission}
      nextMissionUrl={(() => {
        const idx = trail.missions.findIndex((m) => m.id === mission.id);
        const next = idx >= 0 ? trail.missions[idx + 1] : undefined;
        return next ? `/learn/${trail.id}/${next.id}` : null;
      })()}
      fontSize={progress.settings.terminalFontSize}
      onMissionComplete={(hintsUsed) => completeMission(mission.id, mission.xp, hintsUsed)}
    />
  );
}

interface MissionWorkspaceProps {
  mission: NonNullable<ReturnType<typeof getMissionByIds>>;
  nextMissionUrl: string | null;
  fontSize: number;
  onMissionComplete: (hintsUsed: number) => {
    xpGained: number;
    newBadges: string[];
    alreadyCompleted: boolean;
  };
}

function MissionWorkspace({
  mission,
  nextMissionUrl,
  fontSize,
  onMissionComplete,
}: MissionWorkspaceProps) {
  const { t } = useTranslation(['common', 'missions']);
  const registry = useMemo(() => createMvpRegistry(), []);
  const nextIdRef = useRef(1);

  const [ctx, setCtx] = useState<TerminalCtx>(() => ({
    cwd: mission.initialCwd,
    env: { HOME: '/home/learner', USER: 'learner' },
    fs: mission.initialFs,
    history: [],
    user: 'learner',
  }));
  const [entries, setEntries] = useState<TerminalEntry[]>([]);
  const [hintLevel, setHintLevel] = useState(0);
  const [whyError, setWhyError] = useState<WhyErrorInfo | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [cheatOpen, setCheatOpen] = useState(false);
  const [completionState, setCompletionState] = useState<{
    xpGained: number;
    newBadges: string[];
    alreadyCompleted: boolean;
  } | null>(null);
  const [completionOpen, setCompletionOpen] = useState(false);

  const evaluation = useMemo(
    () =>
      evaluateMission(mission, {
        fs: ctx.fs,
        cwd: ctx.cwd,
        history: ctx.history,
      }),
    [ctx.cwd, ctx.fs, ctx.history, mission],
  );

  const handleExecute = useCallback(
    (line: string) => {
      const prompt = formatPrompt(ctx.cwd, ctx.env['HOME'], ctx.user);
      const trimmed = line.trim();
      const added: TerminalEntry[] = [
        { id: nextIdRef.current++, kind: 'command', prompt, text: line },
      ];

      if (trimmed === 'clear') {
        setEntries([]);
        setWhyError(null);
        return;
      }

      const result = executeLine(line, ctx, registry);
      if (result.stdout) {
        added.push({
          id: nextIdRef.current++,
          kind: 'stdout',
          text: result.stdout.replace(/\n$/, ''),
        });
      }
      if (result.stderr) {
        added.push({ id: nextIdRef.current++, kind: 'stderr', text: result.stderr });
      }
      for (const notice of result.notices) {
        added.push({ id: nextIdRef.current++, kind: 'notice', text: notice });
      }

      const nextHistory = trimmed ? [...ctx.history, trimmed] : ctx.history;
      const nextCtx: TerminalCtx = {
        ...ctx,
        fs: result.fs,
        cwd: result.cwd,
        env: result.env,
        history: nextHistory,
      };

      setCtx(nextCtx);
      setEntries((prev) => [...prev, ...added]);
      setWhyError(detectWhyError(result));

      const nextEval = evaluateMission(mission, {
        fs: nextCtx.fs,
        cwd: nextCtx.cwd,
        history: nextCtx.history,
        lastResult: result,
      });

      if (nextEval.allCompleted && !completionState) {
        setCompletionState(onMissionComplete(hintLevel));
        setCompletionOpen(true);
      }
    },
    [completionState, ctx, hintLevel, mission, onMissionComplete, registry],
  );

  const handleCtrlC = useCallback(() => {
    const prompt = formatPrompt(ctx.cwd, ctx.env['HOME'], ctx.user);
    setEntries((prev) => [
      ...prev,
      { id: nextIdRef.current++, kind: 'command', prompt, text: '^C' },
    ]);
  }, [ctx.cwd, ctx.env, ctx.user]);

  const totalObjectives = mission.objectives.length;
  const doneObjectives = evaluation.completedIds.length;
  const progressPct =
    totalObjectives > 0 ? Math.round((doneObjectives / totalObjectives) * 100) : 0;

  const missionDetailsContent = (
    <div className="flex flex-1 flex-col gap-md">
      {/* Back + title (desktop panel only — header handles mobile) */}
      <div className="flex flex-col gap-sm">
        <Link
          to="/learn"
          className="hidden min-h-[44px] items-center gap-xs self-start rounded-sm pr-sm text-label-md font-semibold text-info hover:underline lg:inline-flex"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          <span>{t('common:nav.backToMap')}</span>
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-sm">
          <h1 className="text-headline-lg font-semibold text-text">
            {t(`missions:items.${mission.id}.title`)}
          </h1>
          <div className="flex flex-wrap gap-xs">
            {mission.commands.map((cmd) => (
              <code
                key={cmd}
                className="rounded-sm border border-border bg-surface-raised px-sm py-xs font-mono text-code text-primary"
              >
                {cmd}
              </code>
            ))}
          </div>
        </div>
      </div>

      {/* Story */}
      <div className="flex flex-col gap-xs">
        <h2 className="text-label-md font-semibold text-text-muted">
          {t('common:mission.storyTitle')}
        </h2>
        <p className="text-pretty text-body-md text-text">
          {t(`missions:items.${mission.id}.story`)}
        </p>
      </div>

      {/* Objectives with progress bar */}
      <div className="flex flex-col gap-sm">
        <div className="flex items-center justify-between gap-sm">
          <h2 className="text-label-md font-semibold text-text-muted">
            {t('common:mission.objectivesTitle')}
          </h2>
          <span className="text-label-md text-info tabular-nums">
            {t('common:mission.objectivesProgress', {
              done: evaluation.completedIds.length,
              total: mission.objectives.length,
            })}
          </span>
        </div>

        {/* Thin progress bar */}
        <div
          className="h-2 w-full overflow-hidden rounded-full border border-border bg-surface-raised"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={mission.objectives.length}
          aria-valuenow={evaluation.completedIds.length}
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
            style={{
              width: `${mission.objectives.length > 0 ? Math.round((evaluation.completedIds.length / mission.objectives.length) * 100) : 0}%`,
            }}
          />
        </div>

        <ul className="flex flex-col gap-sm pt-xs">
          {mission.objectives.map((obj) => {
            const done = evaluation.completedIds.includes(obj.id);
            return (
              <li
                key={obj.id}
                className={`flex items-center gap-sm rounded-md border p-sm ${
                  done
                    ? 'border-primary-container bg-primary-container/30'
                    : 'border-border bg-background'
                }`}
              >
                <CheckIcon
                  className={`h-5 w-5 shrink-0 ${done ? 'text-primary' : 'text-border'}`}
                />
                <span className="text-body-md text-text">
                  {t(`missions:items.${mission.id}.objectives.${obj.id}`)}
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Progressive Hints */}
      <div className="flex flex-col gap-sm">
        <h2 className="text-label-md font-semibold text-text-muted">
          {t('common:mission.hintsTitle')}
        </h2>
        <div className="grid grid-cols-3 gap-sm">
          {[1, 2, 3].map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setHintLevel((prev) => Math.max(prev, lvl))}
              className={`lq-pressable min-h-[44px] rounded-md border px-sm text-label-md font-semibold transition-colors ${
                hintLevel >= lvl
                  ? 'border-info bg-surface-raised text-info'
                  : 'border-border bg-surface-raised text-text hover:bg-background'
              }`}
            >
              {t(`common:mission.hint${lvl}`)}
            </button>
          ))}
        </div>

        {hintLevel > 0 && (
          <div className="flex flex-col gap-xs">
            {[1, 2, 3]
              .filter((lvl) => lvl <= hintLevel)
              .map((lvl) => (
                <div
                  key={lvl}
                  className="lq-reveal flex items-start gap-sm rounded-md border border-info/50 bg-background p-sm"
                  role="status"
                >
                  <HelpIcon className="mt-0.5 h-4 w-4 shrink-0 text-info" />
                  <p className="text-pretty text-body-md text-text">
                    {t(`missions:items.${mission.id}.hints.${lvl}`)}
                  </p>
                </div>
              ))}
          </div>
        )}
      </div>

      {/* Official Docs */}
      <div className="mt-auto flex flex-col gap-xs border-t border-border pt-md">
        <span className="text-label-md font-semibold text-text-muted">
          {t('common:mission.officialDocs')}
        </span>
        {mission.sources.map((src) => (
          <a
            key={src.url}
            href={src.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-xs text-body-md text-info underline-offset-4 hover:underline"
          >
            <span>
              {src.title} — {src.section}
            </span>
            <ExternalLinkIcon className="h-4 w-4 shrink-0" />
          </a>
        ))}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-background text-text">
      {/* Compact Mission Header */}
      <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[var(--container-content)] items-center justify-between gap-sm px-md py-sm lg:px-lg">
          <div className="flex min-w-0 items-center gap-sm">
            {/* Desktop: back link with text */}
            <Link
              to="/learn"
              aria-label={t('common:nav.backToMap')}
              className="lq-pressable hidden min-h-[44px] items-center gap-xs rounded-md border border-border bg-surface px-sm text-label-md font-semibold text-text hover:bg-surface-raised lg:inline-flex"
            >
              <ArrowLeftIcon className="h-4 w-4" />
              <span>{t('common:nav.backToMap')}</span>
            </Link>
            {/* Mobile: icon-only back */}
            <Link
              to="/learn"
              aria-label={t('common:nav.backToMap')}
              className="lq-pressable inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border border-border bg-surface text-text hover:bg-surface-raised lg:hidden"
            >
              <ArrowLeftIcon className="h-5 w-5" />
            </Link>

            <div className="min-w-0">
              <h1 className="truncate text-label-md font-semibold text-text">
                {t(`missions:items.${mission.id}.title`)}
              </h1>
              {/* Command badge pill */}
              <div className="mt-xs flex items-center gap-xs">
                {mission.commands.slice(0, 2).map((cmd) => (
                  <code
                    key={cmd}
                    className="rounded-sm border border-border bg-surface-raised px-xs py-[1px] font-mono text-code text-primary"
                  >
                    {cmd}
                  </code>
                ))}
                <span className="text-label-md text-info tabular-nums">
                  {t('common:mission.objectivesProgress', {
                    done: doneObjectives,
                    total: totalObjectives,
                  })}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-sm">
            <button
              type="button"
              onClick={() => setCheatOpen((v) => !v)}
              aria-expanded={cheatOpen}
              className="lq-pressable hidden min-h-[44px] items-center gap-xs rounded-md border border-border bg-surface-raised px-sm text-label-md font-semibold text-text hover:bg-surface lg:inline-flex"
            >
              <HelpIcon className="h-4 w-4" />
              <span>{t('common:mission.cheatSheet')}</span>
            </button>

            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              className="lq-pressable inline-flex min-h-[44px] items-center gap-xs rounded-md border border-border bg-surface-raised px-sm text-label-md font-semibold text-text lg:hidden"
            >
              <InfoIcon className="h-4 w-4" />
              <span>{t('common:mission.details')}</span>
            </button>
          </div>
        </div>

        {/* Thin progress bar under header */}
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPct}
          aria-label={t('common:mission.objectivesProgress', {
            done: doneObjectives,
            total: totalObjectives,
          })}
          className="h-[3px] bg-surface-raised"
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      {/* Main Mission Area — 5/7 grid on desktop */}
      <main className="mx-auto flex w-full max-w-[var(--container-content)] flex-1 flex-col gap-md p-md lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-stretch lg:px-lg lg:py-lg">
        {/* Desktop Left Panel */}
        <aside
          className="lq-enter hidden rounded-lg border border-border bg-surface p-lg lg:flex lg:flex-col lg:gap-lg"
          style={{ '--lq-delay': '0ms' } as React.CSSProperties}
        >
          {missionDetailsContent}
        </aside>

        {/* Terminal Column */}
        <section
          className="lq-enter flex flex-1 flex-col gap-sm"
          style={{ '--lq-delay': '55ms' } as React.CSSProperties}
        >
          {/* Why-error banner */}
          {whyError && (
            <div
              role="status"
              className="lq-reveal flex flex-wrap items-center justify-between gap-sm rounded-md border border-info/40 bg-surface p-sm"
            >
              <div className="flex items-start gap-sm">
                <InfoIcon className="mt-0.5 h-5 w-5 shrink-0 text-info" />
                <div>
                  <p className="text-label-md font-semibold text-text">
                    {t('common:mission.whyErrorTitle')}
                  </p>
                  <p className="text-sm text-text-muted">{t(`common:whyError.${whyError.key}`)}</p>
                </div>
              </div>
              <a
                href={whyError.manualUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-xs text-label-md text-info hover:underline"
              >
                <span>{t('common:mission.openManual')}</span>
                <ExternalLinkIcon className="h-4 w-4" />
              </a>
            </div>
          )}

          <TerminalView
            entries={entries}
            cwd={ctx.cwd}
            home={ctx.env['HOME']}
            user={ctx.user}
            fs={ctx.fs}
            history={ctx.history}
            fontSize={fontSize}
            title={`${mission.trail} — ${mission.commands.join(', ')}`}
            onExecute={handleExecute}
            onCtrlC={handleCtrlC}
          />
        </section>
      </main>

      {/* Mobile Bottom Sheet for Mission Details */}
      <ResponsiveSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        title={t('common:mission.details')}
        closeLabel={t('common:mission.closeDetails')}
      >
        {missionDetailsContent}
      </ResponsiveSheet>

      {/* Desktop Cheat Sheet Drawer */}
      <SideDrawer
        open={cheatOpen}
        onOpenChange={setCheatOpen}
        title={t('common:mission.cheatSheet')}
        closeLabel={t('common:exportImport.close')}
      >
        <CheatSheet />
      </SideDrawer>

      {/* S04 Mission Complete Modal */}
      {completionState && (
        <MissionCompleteModal
          open={completionOpen}
          missionId={mission.id}
          commands={mission.commands}
          xpGained={completionState.xpGained}
          alreadyCompleted={completionState.alreadyCompleted}
          newBadges={completionState.newBadges}
          nextMissionUrl={nextMissionUrl}
          onClose={() => setCompletionOpen(false)}
        />
      )}
    </div>
  );
}
