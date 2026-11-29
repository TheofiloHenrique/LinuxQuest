import { useCallback, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppShell } from '@/components/AppShell';
import { HelpIcon, InfoIcon } from '@/components/Icons';
import { ResponsiveSheet } from '@/components/ResponsiveSheet';
import { useProgress } from '@/features/progress/ProgressContext';
import {
  createDefaultVfs,
  createMvpRegistry,
  executeLine,
  type TerminalCtx,
} from '@/features/terminal';
import { CheatSheet } from '@/features/terminal/ui/CheatSheet';
import { formatPrompt } from '@/features/terminal/ui/prompt';
import { TerminalView, type TerminalEntry } from '@/features/terminal/ui/TerminalView';

function createInitialSandboxCtx(): TerminalCtx {
  return {
    cwd: '/home/learner',
    env: { HOME: '/home/learner', USER: 'learner' },
    fs: createDefaultVfs('learner'),
    history: [],
    user: 'learner',
  };
}

export default function SandboxPage() {
  const { t } = useTranslation();
  const { progress } = useProgress();
  const registry = useMemo(() => createMvpRegistry(), []);
  const nextIdRef = useRef(1);

  const [ctx, setCtx] = useState<TerminalCtx>(createInitialSandboxCtx);
  const [entries, setEntries] = useState<TerminalEntry[]>([]);
  const [confirmReset, setConfirmReset] = useState(false);
  const [cheatOpen, setCheatOpen] = useState(false);

  const handleExecute = useCallback(
    (line: string) => {
      const prompt = formatPrompt(ctx.cwd, ctx.env['HOME'], ctx.user);
      const trimmed = line.trim();
      const added: TerminalEntry[] = [
        { id: nextIdRef.current++, kind: 'command', prompt, text: line },
      ];

      if (trimmed === 'clear') {
        setEntries([]);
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

      setCtx((prev) => ({
        ...prev,
        fs: result.fs,
        cwd: result.cwd,
        env: result.env,
        history: trimmed ? [...prev.history, trimmed] : prev.history,
      }));
      setEntries((prev) => [...prev, ...added]);
    },
    [ctx, registry],
  );

  const handleCtrlC = useCallback(() => {
    const prompt = formatPrompt(ctx.cwd, ctx.env['HOME'], ctx.user);
    setEntries((prev) => [
      ...prev,
      { id: nextIdRef.current++, kind: 'command', prompt, text: '^C' },
    ]);
  }, [ctx.cwd, ctx.env, ctx.user]);

  const handleConfirmReset = () => {
    setCtx(createInitialSandboxCtx());
    setEntries([]);
    setConfirmReset(false);
  };

  return (
    <AppShell>
      <div className="flex flex-1 flex-col gap-sm">
        <div className="flex flex-wrap items-center justify-between gap-sm rounded-md border border-border bg-surface p-sm">
          <div className="flex items-center gap-sm">
            <InfoIcon className="h-5 w-5 shrink-0 text-info" />
            <p className="text-label-md text-text">{t('sandbox.banner')}</p>
          </div>

          <div className="flex items-center gap-sm">
            <button
              type="button"
              onClick={() => setCheatOpen((v) => !v)}
              aria-expanded={cheatOpen}
              className="lq-pressable inline-flex min-h-[44px] items-center gap-xs rounded-md border border-border bg-surface-raised px-sm text-label-md font-semibold text-text hover:bg-background"
            >
              <HelpIcon className="h-4 w-4" />
              <span>{t('sandbox.cheatSheetTitle')}</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="lq-pressable inline-flex min-h-[44px] items-center justify-center rounded-md border border-border bg-surface-raised px-sm text-label-md font-semibold text-text hover:bg-background"
            >
              {t('sandbox.reset')}
            </button>
          </div>
        </div>

        <TerminalView
          entries={entries}
          cwd={ctx.cwd}
          home={ctx.env['HOME']}
          user={ctx.user}
          fs={ctx.fs}
          history={ctx.history}
          fontSize={progress.settings.terminalFontSize}
          title="sandbox — ~"
          onExecute={handleExecute}
          onCtrlC={handleCtrlC}
        />
      </div>

      <ResponsiveSheet
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title={t('sandbox.resetTitle')}
        closeLabel={t('exportImport.close')}
        maxWidthClass="max-w-[360px]"
      >
        <p className="text-body-md text-text-muted">{t('sandbox.resetBody')}</p>
        <div className="mt-lg flex flex-col gap-sm sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => setConfirmReset(false)}
            className="lq-pressable min-h-[44px] rounded-md border border-border bg-surface-raised px-md text-label-md font-semibold text-text hover:bg-background"
          >
            {t('sandbox.cancel')}
          </button>
          <button
            type="button"
            onClick={handleConfirmReset}
            className="lq-pressable min-h-[44px] rounded-md bg-danger px-md text-label-md font-semibold text-on-danger"
          >
            {t('sandbox.resetConfirm')}
          </button>
        </div>
      </ResponsiveSheet>

      <ResponsiveSheet
        open={cheatOpen}
        onOpenChange={setCheatOpen}
        title={t('sandbox.cheatSheetTitle')}
        closeLabel={t('exportImport.close')}
      >
        <CheatSheet />
      </ResponsiveSheet>
    </AppShell>
  );
}
