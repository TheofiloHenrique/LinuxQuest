import type { Command } from '../engine/types';
import {
  cloneNode,
  hasPermission,
  normalizePath,
  removeNode,
  resolveNode,
  setNode,
  splitPath,
} from '../engine/vfs';

export const mvCommand: Command = {
  name: 'mv',
  supportedOptions: [],
  run: (ctx, args) => {
    if (args.length === 0) {
      return { stdout: '', stderr: 'mv: missing file operand', exitCode: 1, fs: ctx.fs };
    }
    if (args.length === 1) {
      return {
        stdout: '',
        stderr: `mv: missing destination file operand after '${args[0]}'`,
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
        stderr: `mv: target '${rawDest}' is not a directory`,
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
        stderrLines.push(`mv: cannot stat '${rawSrc}': No such file or directory`);
        exitCode = 1;
        continue;
      }

      const { parent: srcParent, base: srcBase } = splitPath(srcAbs);
      const srcParentNode = resolveNode(fs, srcParent);
      if (!srcParentNode || !hasPermission(srcParentNode, ctx.user, 'w')) {
        stderrLines.push(`mv: cannot move '${rawSrc}': Permission denied`);
        exitCode = 1;
        continue;
      }

      const targetAbs =
        destNode && destNode.type === 'dir' ? normalizePath(srcBase, destAbs, home) : destAbs;

      if (srcNode.type === 'dir' && (targetAbs === srcAbs || targetAbs.startsWith(`${srcAbs}/`))) {
        stderrLines.push(`mv: cannot move '${rawSrc}' to a subdirectory of itself, '${rawDest}'`);
        exitCode = 1;
        continue;
      }

      const { parent: destParent, base: destBase } = splitPath(targetAbs);
      const destParentNode = resolveNode(fs, destParent);
      if (!destParentNode || destParentNode.type !== 'dir') {
        stderrLines.push(`mv: cannot move '${rawSrc}' to '${rawDest}': No such file or directory`);
        exitCode = 1;
        continue;
      }

      if (!hasPermission(destParentNode, ctx.user, 'w')) {
        stderrLines.push(`mv: cannot move '${rawSrc}' to '${rawDest}': Permission denied`);
        exitCode = 1;
        continue;
      }

      if (targetAbs !== srcAbs) {
        fs = setNode(fs, targetAbs, cloneNode(srcNode, destBase));
        fs = removeNode(fs, srcAbs);
      }
    }

    return {
      stdout: '',
      stderr: stderrLines.join('\n'),
      exitCode,
      fs,
    };
  },
};
