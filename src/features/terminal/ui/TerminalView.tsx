import { memo, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertIcon, InfoIcon } from '@/components/Icons';
import { MVP_COMMANDS, resolveNode } from '@/features/terminal';
import type { VFSState } from '@/features/terminal';
import { formatPrompt } from './prompt';

export interface TerminalEntry {
  id: number;
  kind: 'command' | 'stdout' | 'stderr' | 'notice';
  prompt?: string;
  text: string;
}

const MAX_OUTPUT_LINES = 500;
const QUICK_KEYS = ['Tab', 'Ctrl+C', '↑', '↓', '|', '~', '/', '-'] as const;

const TerminalLine = memo(function TerminalLine({ entry }: { entry: TerminalEntry }) {
  if (entry.kind === 'command') {
    return (
      <div className="flex flex-wrap items-baseline gap-sm break-all">
        <span className="text-terminal-prompt select-none">{entry.prompt}</span>
        <span className="text-terminal-text">{entry.text}</span>
      </div>
    );
  }

  if (entry.kind === 'stderr') {
    return (
      <div className="flex items-start gap-sm whitespace-pre-wrap break-words text-terminal-error">
        <AlertIcon className="mt-1 h-4 w-4 shrink-0" />
        <span>{entry.text}</span>
      </div>
    );
  }

  if (entry.kind === 'notice') {
    return (
      <div className="flex items-start gap-sm whitespace-pre-wrap break-words text-info">
        <InfoIcon className="mt-1 h-4 w-4 shrink-0" />
        <span>{entry.text}</span>
      </div>
    );
  }

  return <div className="whitespace-pre-wrap break-words text-terminal-text">{entry.text}</div>;
});

interface TerminalViewProps {
  entries: TerminalEntry[];
  cwd: string;
  home?: string;
  user?: string;
  fs: VFSState;
  history: string[];
  fontSize?: number;
  title?: string;
  onExecute: (commandLine: string) => void;
  onCtrlC?: () => void;
}

export function TerminalView({
  entries,
  cwd,
  home = '/home/learner',
  user = 'learner',
  fs,
  history,
  fontSize = 15,
  title,
  onExecute,
  onCtrlC,
}: TerminalViewProps) {
  const { t } = useTranslation();
  const [input, setInput] = useState('');
  const [historyIndex, setHistoryIndex] = useState<number | null>(null);
  const outputRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const visibleEntries = entries.slice(-MAX_OUTPUT_LINES);
  const prompt = formatPrompt(cwd, home, user);

  useEffect(() => {
    const el = outputRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [visibleEntries.length]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cmd = input;
    setInput('');
    setHistoryIndex(null);
    onExecute(cmd);
  };

  const stepHistory = (direction: 'up' | 'down') => {
    if (history.length === 0) return;
    if (direction === 'up') {
      const nextIdx = historyIndex === null ? history.length - 1 : Math.max(0, historyIndex - 1);
      setHistoryIndex(nextIdx);
      setInput(history[nextIdx] ?? '');
    } else {
      if (historyIndex === null) return;
      if (historyIndex >= history.length - 1) {
        setHistoryIndex(null);
        setInput('');
      } else {
        const nextIdx = historyIndex + 1;
        setHistoryIndex(nextIdx);
        setInput(history[nextIdx] ?? '');
      }
    }
  };

  const applyAutocomplete = () => {
    const parts = input.split(/\s+/);
    const last = parts[parts.length - 1] ?? '';

    if (parts.length <= 1) {
      const matches = MVP_COMMANDS.map((c) => c.name).filter((name) => name.startsWith(last));
      if (matches.length === 1 && matches[0]) {
        setInput(`${matches[0]} `);
      }
      return;
    }

    const dirNode = resolveNode(fs, cwd);
    if (!dirNode || dirNode.type !== 'dir') return;

    const matches = Object.keys(dirNode.children)
      .filter((name) => name.startsWith(last))
      .sort((a, b) => a.localeCompare(b));

    if (matches.length === 1 && matches[0]) {
      const match = matches[0];
      const child = dirNode.children[match];
      const suffix = child?.type === 'dir' ? '/' : '';
      const prefix = input.slice(0, input.length - last.length);
      setInput(`${prefix}${match}${suffix}`);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      stepHistory('up');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      stepHistory('down');
    } else if (e.key === 'Tab') {
      e.preventDefault();
      applyAutocomplete();
    } else if (e.ctrlKey && e.key.toLowerCase() === 'c') {
      e.preventDefault();
      setInput('');
      setHistoryIndex(null);
      onCtrlC?.();
    }
  };

  const handleQuickKey = (key: (typeof QUICK_KEYS)[number]) => {
    inputRef.current?.focus();
    if (key === 'Tab') {
      applyAutocomplete();
    } else if (key === 'Ctrl+C') {
      setInput('');
      setHistoryIndex(null);
      onCtrlC?.();
    } else if (key === '↑') {
      stepHistory('up');
    } else if (key === '↓') {
      stepHistory('down');
    } else {
      setInput((prev) => `${prev}${key}`);
    }
  };

  const safeFontSize = Math.max(14, Math.min(20, fontSize));

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-sm">
      <section
        aria-label={t('terminal.inputLabel')}
        onClick={() => inputRef.current?.focus()}
        className="flex min-h-[280px] flex-1 cursor-text flex-col overflow-hidden rounded-md border border-border bg-terminal-bg transition-colors duration-150 focus-within:border-info/60"
      >
        <div className="flex shrink-0 items-center justify-between gap-sm border-b border-border bg-surface px-md py-sm">
          <div className="flex items-center gap-xs" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full border border-border bg-surface-raised" />
            <span className="h-2.5 w-2.5 rounded-full border border-border bg-surface-raised" />
            <span className="h-2.5 w-2.5 rounded-full border border-border bg-surface-raised" />
          </div>
          <span className="truncate font-mono text-code text-text-muted">
            {title ?? `${user}@linux-quest`}
          </span>
          <span
            className="hidden h-2 w-2 shrink-0 rounded-full bg-primary/70 sm:inline-block"
            aria-hidden="true"
          />
        </div>

        <div
          ref={outputRef}
          aria-live="polite"
          style={{ fontSize: `${safeFontSize}px` }}
          className="lq-sheet-scroll flex flex-1 flex-col gap-xs overflow-y-auto p-md font-mono leading-[1.5] text-terminal-text"
        >
          {visibleEntries.map((entry) => (
            <TerminalLine key={entry.id} entry={entry} />
          ))}

          <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-sm pt-xs">
            <label
              htmlFor="terminal-cmd-input"
              className="shrink-0 text-terminal-prompt select-none"
            >
              {prompt}
            </label>
            <div className="flex min-w-[140px] flex-1 items-center gap-xs">
              <input
                ref={inputRef}
                id="terminal-cmd-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="send"
                placeholder={t('terminal.placeholder')}
                aria-label={t('terminal.inputLabel')}
                style={{ fontSize: `${safeFontSize}px` }}
                className="min-h-[44px] w-full border-0 bg-transparent p-0 font-mono text-terminal-text placeholder:text-text-muted/60 focus:outline-none"
              />
              {input.length === 0 && (
                <span
                  aria-hidden="true"
                  className="lq-cursor hidden h-4 w-2 shrink-0 bg-terminal-prompt/80 sm:inline-block"
                />
              )}
            </div>
          </form>
        </div>
      </section>

      <div
        role="toolbar"
        aria-label={t('terminal.quickKeysLabel')}
        className="flex items-center gap-sm overflow-x-auto pb-xs md:hidden"
      >
        {QUICK_KEYS.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => handleQuickKey(key)}
            className="lq-pressable inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-sm border border-border bg-surface-raised px-sm font-mono text-code text-text hover:bg-surface"
          >
            {key}
          </button>
        ))}
      </div>
    </div>
  );
}
