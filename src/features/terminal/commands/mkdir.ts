import type { Command } from '../engine/types';
import {
  createDir,
  hasPermission,
  normalizePath,
  resolveNode,
  setNode,
  splitPath,
} from '../engine/vfs';

export const mkdirCommand: Command = {
  name: 'mkdir',
  supportedOptions: [],
  run: (ctx, args) => {
    if (args.length === 0) {
      return {
        stdout: '',
        stderr: 'mkdir: missing operand',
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
      if (resolveNode(fs, absPath)) {
        stderrLines.push(`mkdir: cannot create directory '${rawTarget}': File exists`);
        exitCode = 1;
        continue;
      }

      const { parent, base } = splitPath(absPath);
      const parentNode = resolveNode(fs, parent);
      if (!parentNode) {
        stderrLines.push(
          `mkdir: cannot create directory '${rawTarget}': No such file or directory`,
        );
        exitCode = 1;
        continue;
      }

      if (parentNode.type !== 'dir') {
        stderrLines.push(`mkdir: cannot create directory '${rawTarget}': Not a directory`);
        exitCode = 1;
        continue;
      }

      if (!hasPermission(parentNode, ctx.user, 'w')) {
        stderrLines.push(`mkdir: cannot create directory '${rawTarget}': Permission denied`);
        exitCode = 1;
        continue;
      }

      fs = setNode(fs, absPath, createDir(base, {}, ctx.user));
    }

    return {
      stdout: '',
      stderr: stderrLines.join('\n'),
      exitCode,
      fs,
    };
  },
};
