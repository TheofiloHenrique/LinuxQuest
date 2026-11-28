import type { Command } from '../engine/types';
import {
  createFile,
  hasPermission,
  normalizePath,
  resolveNode,
  setNode,
  splitPath,
} from '../engine/vfs';

export const touchCommand: Command = {
  name: 'touch',
  supportedOptions: [],
  run: (ctx, args) => {
    if (args.length === 0) {
      return {
        stdout: '',
        stderr: 'touch: missing file operand',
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
      const existing = resolveNode(fs, absPath);

      if (existing) {
        if (!hasPermission(existing, ctx.user, 'w')) {
          stderrLines.push(`touch: cannot touch '${rawTarget}': Permission denied`);
          exitCode = 1;
          continue;
        }
        fs = setNode(fs, absPath, { ...existing, mtime: existing.mtime + 1 });
        continue;
      }

      const { parent, base } = splitPath(absPath);
      const parentNode = resolveNode(fs, parent);
      if (!parentNode || parentNode.type !== 'dir') {
        stderrLines.push(`touch: cannot touch '${rawTarget}': No such file or directory`);
        exitCode = 1;
        continue;
      }

      if (!hasPermission(parentNode, ctx.user, 'w')) {
        stderrLines.push(`touch: cannot touch '${rawTarget}': Permission denied`);
        exitCode = 1;
        continue;
      }

      fs = setNode(fs, absPath, createFile(base, '', ctx.user));
    }

    return {
      stdout: '',
      stderr: stderrLines.join('\n'),
      exitCode,
      fs,
    };
  },
};
