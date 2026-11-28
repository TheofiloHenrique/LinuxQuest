import type { WordSegment } from './tokenizer';
import type { Token } from './tokenizer';
import type { TerminalCtx } from './types';
import { normalizePath, resolveNode, splitPath } from './vfs';

export interface ParsedCommand {
  words: WordSegment[][];
  redirectOut?: {
    target: WordSegment[];
    append: boolean;
  };
}

export type ParseResult = { ok: true; pipeline: ParsedCommand[] } | { ok: false; error: string };

export function parse(tokens: Token[]): ParseResult {
  if (tokens.length === 0) {
    return { ok: true, pipeline: [] };
  }

  const pipeline: ParsedCommand[] = [];
  let current: ParsedCommand = { words: [] };

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (!token) continue;

    if (token.type === 'pipe') {
      if (current.words.length === 0) {
        return { ok: false, error: "bash: syntax error near unexpected token `|'" };
      }
      pipeline.push(current);
      current = { words: [] };
      continue;
    }

    if (token.type === 'redirect_out' || token.type === 'redirect_append') {
      const next = tokens[i + 1];
      if (!next || next.type !== 'word') {
        const sym = next?.type === 'pipe' ? '|' : 'newline';
        return { ok: false, error: `bash: syntax error near unexpected token \`${sym}'` };
      }
      current.redirectOut = {
        target: next.segments,
        append: token.type === 'redirect_append',
      };
      i++;
      continue;
    }

    current.words.push(token.segments);
  }

  if (current.words.length === 0) {
    return { ok: false, error: "bash: syntax error near unexpected token `|'" };
  }

  pipeline.push(current);
  return { ok: true, pipeline };
}

function expandVariables(text: string, env: Record<string, string>): string {
  return text.replace(
    /\$\{([A-Za-z_][A-Za-z0-9_]*)\}|\$([A-Za-z_][A-Za-z0-9_]*)/g,
    (_, braced, plain) => {
      const name = (braced ?? plain) as string;
      return env[name] ?? '';
    },
  );
}

function globToRegExp(pattern: string): RegExp {
  let regex = '^';
  for (const ch of pattern) {
    if (ch === '*') {
      regex += '.*';
    } else if (ch === '?') {
      regex += '.';
    } else if ('\\^$.|+()[]{}'.includes(ch)) {
      regex += `\\${ch}`;
    } else {
      regex += ch;
    }
  }
  regex += '$';
  return new RegExp(regex);
}

function expandGlob(pattern: string, ctx: TerminalCtx): string[] {
  const home = ctx.env['HOME'] ?? `/home/${ctx.user}`;
  const isTilde = pattern === '~' || pattern.startsWith('~/');
  const slashIdx = pattern.lastIndexOf('/');

  const rawDir = slashIdx >= 0 ? pattern.slice(0, slashIdx) || '/' : '';
  const basePattern = slashIdx >= 0 ? pattern.slice(slashIdx + 1) : pattern;

  if (!basePattern.includes('*') && !basePattern.includes('?')) {
    return [pattern];
  }

  const absDir = rawDir === '' ? ctx.cwd : normalizePath(rawDir, ctx.cwd, home);
  const dirNode = resolveNode(ctx.fs, absDir);
  if (!dirNode || dirNode.type !== 'dir') {
    return [pattern];
  }

  const matcher = globToRegExp(basePattern);
  const matches = Object.keys(dirNode.children)
    .filter((name) => {
      if (name.startsWith('.') && !basePattern.startsWith('.')) {
        return false;
      }
      return matcher.test(name);
    })
    .sort((a, b) => a.localeCompare(b));

  if (matches.length === 0) {
    return [pattern];
  }

  if (rawDir === '') {
    return matches;
  }

  const prefix = rawDir === '/' ? '/' : `${isTilde ? rawDir : rawDir}/`;
  return matches.map((m) => (prefix === '/' ? `/${m}` : `${prefix}${m}`));
}

/**
 * Expands `~`, `$VAR` / `${VAR}`, and unquoted globs (`*`, `?`) for a single word.
 */
export function expandWord(segments: WordSegment[], ctx: TerminalCtx): string[] {
  const home = ctx.env['HOME'] ?? `/home/${ctx.user}`;
  let combined = '';
  let hasUnquotedGlob = false;

  for (let idx = 0; idx < segments.length; idx++) {
    const seg = segments[idx];
    if (!seg) continue;

    if (seg.quoted === 'single') {
      combined += seg.value;
      continue;
    }

    let val = expandVariables(seg.value, ctx.env);

    if (seg.quoted === 'none') {
      if (idx === 0 && (val === '~' || val.startsWith('~/'))) {
        val = val === '~' ? home : `${home}${val.slice(1)}`;
      }
      if (val.includes('*') || val.includes('?')) {
        hasUnquotedGlob = true;
      }
    }

    combined += val;
  }

  if (!hasUnquotedGlob) {
    return [combined];
  }

  // Only expand globs in the final path segment (standard simple globbing)
  const { base } = splitPath(combined.startsWith('/') ? combined : `/${combined}`);
  if (!base.includes('*') && !base.includes('?')) {
    return [combined];
  }

  return expandGlob(combined, ctx);
}
