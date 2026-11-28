import { expandWord, parse } from './parser';
import { findUnsupportedOption, type CommandRegistry } from './registry';
import { tokenize } from './tokenizer';
import type { ExecutionResult, TerminalCtx } from './types';
import { createFile, hasPermission, normalizePath, resolveNode, setNode, splitPath } from './vfs';

export function formatUnsupportedOptionNotice(commandName: string, option: string): string {
  return `Linux Quest: "${commandName}" is a real command, but the "${option}" option is not simulated yet.`;
}

function writeRedirectOutput(
  ctx: TerminalCtx,
  rawTarget: string,
  content: string,
  append: boolean,
): { fs: TerminalCtx['fs']; stderr?: string } {
  const home = ctx.env['HOME'] ?? `/home/${ctx.user}`;
  const absPath = normalizePath(rawTarget, ctx.cwd, home);
  const existing = resolveNode(ctx.fs, absPath);

  if (existing) {
    if (existing.type === 'dir') {
      return { fs: ctx.fs, stderr: `bash: ${rawTarget}: Is a directory` };
    }
    if (!hasPermission(existing, ctx.user, 'w')) {
      return { fs: ctx.fs, stderr: `bash: ${rawTarget}: Permission denied` };
    }
    const nextContent = append ? `${existing.content}${content}` : content;
    return {
      fs: setNode(ctx.fs, absPath, { ...existing, content: nextContent }),
    };
  }

  const { parent, base } = splitPath(absPath);
  const parentNode = resolveNode(ctx.fs, parent);
  if (!parentNode || parentNode.type !== 'dir') {
    return { fs: ctx.fs, stderr: `bash: ${rawTarget}: No such file or directory` };
  }
  if (!hasPermission(parentNode, ctx.user, 'w')) {
    return { fs: ctx.fs, stderr: `bash: ${rawTarget}: Permission denied` };
  }

  return {
    fs: setNode(ctx.fs, absPath, createFile(base, content, ctx.user)),
  };
}

/**
 * Purely executes a shell input line against `ctx` and `registry`.
 * Never mutates `ctx` or touches the DOM/real filesystem.
 */
export function executeLine(
  input: string,
  ctx: TerminalCtx,
  registry: CommandRegistry,
): ExecutionResult {
  const trimmed = input.trim();
  if (trimmed === '') {
    return {
      stdout: '',
      stderr: '',
      exitCode: 0,
      fs: ctx.fs,
      cwd: ctx.cwd,
      env: ctx.env,
      notices: [],
    };
  }

  const tokenized = tokenize(input);
  if (!tokenized.ok) {
    return {
      stdout: '',
      stderr: tokenized.error,
      exitCode: 2,
      fs: ctx.fs,
      cwd: ctx.cwd,
      env: ctx.env,
      notices: [],
    };
  }

  const parsed = parse(tokenized.tokens);
  if (!parsed.ok) {
    return {
      stdout: '',
      stderr: parsed.error,
      exitCode: 2,
      fs: ctx.fs,
      cwd: ctx.cwd,
      env: ctx.env,
      notices: [],
    };
  }

  let currentCtx: TerminalCtx = ctx;
  let stdin = '';
  let lastExitCode = 0;
  const stderrLines: string[] = [];
  const notices: string[] = [];

  for (const stage of parsed.pipeline) {
    const expandedWords = stage.words.flatMap((word) => expandWord(word, currentCtx));
    const [commandName, ...args] = expandedWords;

    if (!commandName) {
      continue;
    }

    const command = registry.get(commandName);
    if (!command) {
      stderrLines.push(`bash: ${commandName}: command not found`);
      stdin = '';
      lastExitCode = 127;
      continue;
    }

    const unsupported = findUnsupportedOption(args, command.supportedOptions);
    if (unsupported) {
      notices.push(formatUnsupportedOptionNotice(command.name, unsupported));
      stdin = '';
      lastExitCode = 2;
      continue;
    }

    const result = command.run(currentCtx, args, stdin);
    currentCtx = {
      ...currentCtx,
      fs: result.fs,
      cwd: result.cwd ?? currentCtx.cwd,
      env: result.env ?? currentCtx.env,
    };

    if (result.stderr) {
      stderrLines.push(result.stderr);
    }
    if (result.notice) {
      notices.push(result.notice);
    }

    stdin = result.stdout;
    lastExitCode = result.exitCode;

    if (stage.redirectOut) {
      const [target] = expandWord(stage.redirectOut.target, currentCtx);
      if (target) {
        const redirectRes = writeRedirectOutput(
          currentCtx,
          target,
          stdin,
          stage.redirectOut.append,
        );
        currentCtx = { ...currentCtx, fs: redirectRes.fs };
        if (redirectRes.stderr) {
          stderrLines.push(redirectRes.stderr);
          lastExitCode = 1;
        }
        stdin = '';
      }
    }
  }

  return {
    stdout: stdin,
    stderr: stderrLines.join('\n'),
    exitCode: lastExitCode,
    fs: currentCtx.fs,
    cwd: currentCtx.cwd,
    env: currentCtx.env,
    notices,
  };
}
