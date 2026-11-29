import { MVP_COMMANDS } from '@/features/terminal';
import { CURATED_MAN_PAGES } from '@/features/terminal/commands/manPages';

export function CheatSheet() {
  return (
    <ul className="flex flex-col gap-sm">
      {MVP_COMMANDS.map((cmd) => {
        const page = CURATED_MAN_PAGES[cmd.name];
        return (
          <li
            key={cmd.name}
            className="rounded-md border border-border bg-background p-sm transition-colors"
          >
            <div className="flex flex-wrap items-center justify-between gap-sm">
              <code className="rounded-sm border border-border bg-surface-raised px-sm py-xs font-mono text-code text-primary">
                {cmd.name}
              </code>
              {page && (
                <span className="font-mono text-xs text-text-muted break-all">{page.synopsis}</span>
              )}
            </div>
            {page && <p className="mt-xs text-sm text-text-muted">{page.description}</p>}
          </li>
        );
      })}
    </ul>
  );
}
