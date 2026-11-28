import type { Command } from '../engine/types';
import { hasPermission, normalizePath, removeNode, resolveNode, splitPath } from '../engine/vfs';

export const rmCommand: Command = {
  name: 'rm',
  supportedOptions: [],
  run: (ctx, args) => {
    if (args.length === 0) {
      return {
        stdout: '',
        stderr: 'rm: missing operand',
        exitCode: 1,
        fs: ctx.fs,
      };
    }

    const home = ctx.env['HOME'] ?? `/home/${ctx.user}`;
    let fs = ctx.fs;
    const stderrLines: string[] = [];
    let exitCode = 0;

    for (const rawTarget of args) {
      const absPath = normalizePath(rawTarget, ctx.cwd, home);
      const node = resolveNode(fs, absPath);

      if (!node) {
        stderrLines.push(`rm: cannot remove '${rawTarget}': No such file or directory`);
        exitCode = 1;
        continue;
      }

      if (node.type === 'dir') {
        stderrLines.push(`rm: cannot remove '${rawTarget}': Is a directory`);
        exitCode = 1;
        continue;
      }

      const { parent } = splitPath(absPath);
      const parentNode = resolveNode(fs, parent);
      if (!parentNode || !hasPermission(parentNode, ctx.user, 'w')) {
        stderrLines.push(`rm: cannot remove '${rawTarget}': Permission denied`);
        exitCode = 1;
        continue;
      }

      fs = removeNode(fs, absPath);
    }

    return {
      stdout: '',
      stderr: stderrLines.join('\n'),
      exitCode,
      fs,
    };
  },
};
