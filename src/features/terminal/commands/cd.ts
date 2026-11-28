import type { Command } from '../engine/types';
import { hasPermission, normalizePath, resolveNode } from '../engine/vfs';

export const cdCommand: Command = {
  name: 'cd',
  supportedOptions: [],
  run: (ctx, args) => {
    if (args.length > 1) {
      return {
        stdout: '',
        stderr: 'bash: cd: too many arguments',
        exitCode: 1,
        fs: ctx.fs,
      };
    }

    const home = ctx.env['HOME'] ?? `/home/${ctx.user}`;
    const rawTarget = args[0] ?? '~';
    const absPath = normalizePath(rawTarget, ctx.cwd, home);
    const node = resolveNode(ctx.fs, absPath);

    if (!node) {
      return {
        stdout: '',
        stderr: `bash: cd: ${rawTarget}: No such file or directory`,
        exitCode: 1,
        fs: ctx.fs,
      };
    }

    if (node.type !== 'dir') {
      return {
        stdout: '',
        stderr: `bash: cd: ${rawTarget}: Not a directory`,
        exitCode: 1,
        fs: ctx.fs,
      };
    }

    if (!hasPermission(node, ctx.user, 'x')) {
      return {
        stdout: '',
        stderr: `bash: cd: ${rawTarget}: Permission denied`,
        exitCode: 1,
        fs: ctx.fs,
      };
    }

    return {
      stdout: '',
      stderr: '',
      exitCode: 0,
      fs: ctx.fs,
      cwd: absPath,
    };
  },
};
