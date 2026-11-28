import type { Command } from '../engine/types';
import {
  cloneNode,
  hasPermission,
  normalizePath,
  resolveNode,
  setNode,
  splitPath,
} from '../engine/vfs';

export const cpCommand: Command = {
  name: 'cp',
  supportedOptions: [],
  run: (ctx, args) => {
    if (args.length === 0) {
      return { stdout: '', stderr: 'cp: missing file operand', exitCode: 1, fs: ctx.fs };
    }
    if (args.length === 1) {
      return {
        stdout: '',
        stderr: `cp: missing destination file operand after '${args[0]}'`,
        exitCode: 1,
        fs: ctx.fs,
      };
    }

    const home = ctx.env['HOME'] ?? `/home/${ctx.user}`;
    const rawDest = args[args.length - 1] ?? '';
    const sources = args.slice(0, -1);
    const destAbs = normalizePath(rawDest, ctx.cwd, home);
    const destNode = resolveNode(ctx.fs, destAbs);

    if (sources.length > 1 && (!destNode || destNode.type !== 'dir')) {
      return {
        stdout: '',
        stderr: `cp: target '${rawDest}' is not a directory`,
        exitCode: 1,
        fs: ctx.fs,
      };
    }

    let fs = ctx.fs;
    const stderrLines: string[] = [];
    let exitCode = 0;

    for (const rawSrc of sources) {
      const srcAbs = normalizePath(rawSrc, ctx.cwd, home);
      const srcNode = resolveNode(fs, srcAbs);

      if (!srcNode) {
        stderrLines.push(`cp: cannot stat '${rawSrc}': No such file or directory`);
        exitCode = 1;
        continue;
      }

      if (srcNode.type === 'dir') {
        stderrLines.push(`cp: -r not specified; omitting directory '${rawSrc}'`);
        exitCode = 1;
        continue;
      }

      if (!hasPermission(srcNode, ctx.user, 'r')) {
        stderrLines.push(`cp: cannot open '${rawSrc}' for reading: Permission denied`);
        exitCode = 1;
        continue;
      }

      const { base: srcBase } = splitPath(srcAbs);
      const targetAbs =
        destNode && destNode.type === 'dir' ? normalizePath(srcBase, destAbs, home) : destAbs;

      const { parent, base } = splitPath(targetAbs);
      const parentNode = resolveNode(fs, parent);
      if (!parentNode || parentNode.type !== 'dir') {
        stderrLines.push(`cp: cannot create regular file '${rawDest}': No such file or directory`);
        exitCode = 1;
        continue;
      }

      if (!hasPermission(parentNode, ctx.user, 'w')) {
        stderrLines.push(`cp: cannot create regular file '${rawDest}': Permission denied`);
        exitCode = 1;
        continue;
      }

      fs = setNode(fs, targetAbs, cloneNode(srcNode, base));
    }

    return {
      stdout: '',
      stderr: stderrLines.join('\n'),
      exitCode,
      fs,
    };
  },
};
