import type { Command } from '../engine/types';
import { hasPermission, normalizePath, resolveNode } from '../engine/vfs';

export const catCommand: Command = {
  name: 'cat',
  supportedOptions: [],
  run: (ctx, args, stdin) => {
    if (args.length === 0) {
      return {
        stdout: stdin,
        stderr: '',
        exitCode: 0,
        fs: ctx.fs,
      };
    }

    const home = ctx.env['HOME'] ?? `/home/${ctx.user}`;
    const outParts: string[] = [];
    const stderrLines: string[] = [];
    let exitCode = 0;

    for (const rawTarget of args) {
      if (rawTarget === '-') {
        outParts.push(stdin);
        continue;
      }

      const absPath = normalizePath(rawTarget, ctx.cwd, home);
      const node = resolveNode(ctx.fs, absPath);

      if (!node) {
        stderrLines.push(`cat: ${rawTarget}: No such file or directory`);
        exitCode = 1;
        continue;
      }

      if (node.type === 'dir') {
        stderrLines.push(`cat: ${rawTarget}: Is a directory`);
        exitCode = 1;
        continue;
      }

      if (!hasPermission(node, ctx.user, 'r')) {
        stderrLines.push(`cat: ${rawTarget}: Permission denied`);
        exitCode = 1;
        continue;
      }

      outParts.push(node.content);
    }

    return {
      stdout: outParts.join(''),
      stderr: stderrLines.join('\n'),
      exitCode,
      fs: ctx.fs,
    };
  },
};
