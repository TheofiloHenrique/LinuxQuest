import type { Command } from '../engine/types';
import { hasPermission, normalizePath, resolveNode } from '../engine/vfs';

export const lsCommand: Command = {
  name: 'ls',
  supportedOptions: [],
  run: (ctx, args) => {
    const home = ctx.env['HOME'] ?? `/home/${ctx.user}`;
    const targets = args.length === 0 ? ['.'] : args;
    const stdoutBlocks: string[] = [];
    const stderrLines: string[] = [];
    let exitCode = 0;

    for (const rawTarget of targets) {
      const absPath = normalizePath(rawTarget, ctx.cwd, home);
      const node = resolveNode(ctx.fs, absPath);

      if (!node) {
        stderrLines.push(`ls: cannot access '${rawTarget}': No such file or directory`);
        // TODO(verify): confirm exit code 2 vs 1 on GNU coreutils ls when target is missing
        exitCode = 2;
        continue;
      }

      if (node.type === 'file') {
        stdoutBlocks.push(rawTarget);
        continue;
      }

      if (!hasPermission(node, ctx.user, 'r')) {
        stderrLines.push(`ls: cannot open directory '${rawTarget}': Permission denied`);
        exitCode = 2;
        continue;
      }

      const entries = Object.keys(node.children)
        .filter((name) => !name.startsWith('.'))
        .sort((a, b) => a.localeCompare(b));

      const listing = entries.join('  ');
      if (targets.length > 1) {
        stdoutBlocks.push(`${rawTarget}:\n${listing}`);
      } else if (listing !== '') {
        stdoutBlocks.push(listing);
      }
    }

    const stdout = stdoutBlocks.length > 0 ? `${stdoutBlocks.join('\n\n')}\n` : '';
    return {
      stdout,
      stderr: stderrLines.join('\n'),
      exitCode,
      fs: ctx.fs,
    };
  },
};
