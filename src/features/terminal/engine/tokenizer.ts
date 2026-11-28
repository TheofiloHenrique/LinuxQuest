export interface WordSegment {
  value: string;
  quoted: 'none' | 'single' | 'double';
}

export type Token =
  | { type: 'word'; segments: WordSegment[] }
  | { type: 'pipe' }
  | { type: 'redirect_out' }
  | { type: 'redirect_append' };

export type TokenizeResult = { ok: true; tokens: Token[] } | { ok: false; error: string };

/**
 * Splits a shell input line into words and operators (`|`, `>`, `>>`),
 * preserving quote context per segment for accurate expansion later.
 */
export function tokenize(input: string): TokenizeResult {
  const tokens: Token[] = [];
  let i = 0;
  const len = input.length;

  while (i < len) {
    const ch = input[i];
    if (ch === undefined) break;

    if (ch === ' ' || ch === '\t' || ch === '\n') {
      i++;
      continue;
    }

    if (ch === '|') {
      tokens.push({ type: 'pipe' });
      i++;
      continue;
    }

    if (ch === '>') {
      if (input[i + 1] === '>') {
        tokens.push({ type: 'redirect_append' });
        i += 2;
      } else {
        tokens.push({ type: 'redirect_out' });
        i++;
      }
      continue;
    }

    const segments: WordSegment[] = [];
    let current = '';
    let currentQuoted: 'none' | 'single' | 'double' = 'none';

    const flushSegment = () => {
      if (current.length > 0 || currentQuoted !== 'none') {
        segments.push({ value: current, quoted: currentQuoted });
        current = '';
      }
    };

    while (i < len) {
      const c = input[i];
      if (c === undefined || c === ' ' || c === '\t' || c === '\n' || c === '|' || c === '>') {
        break;
      }

      if (c === "'") {
        flushSegment();
        currentQuoted = 'single';
        i++;
        let closed = false;
        while (i < len) {
          const inner = input[i];
          if (inner === "'") {
            closed = true;
            i++;
            break;
          }
          current += inner;
          i++;
        }
        if (!closed) {
          return { ok: false, error: "bash: unexpected EOF while looking for matching `''" };
        }
        flushSegment();
        currentQuoted = 'none';
        continue;
      }

      if (c === '"') {
        flushSegment();
        currentQuoted = 'double';
        i++;
        let closed = false;
        while (i < len) {
          const inner = input[i];
          if (inner === '"') {
            closed = true;
            i++;
            break;
          }
          if (inner === '\\' && i + 1 < len) {
            const next = input[i + 1];
            if (next === '"' || next === '\\' || next === '$') {
              current += next;
              i += 2;
              continue;
            }
          }
          current += inner;
          i++;
        }
        if (!closed) {
          return { ok: false, error: 'bash: unexpected EOF while looking for matching `"\'' };
        }
        flushSegment();
        currentQuoted = 'none';
        continue;
      }

      if (c === '\\' && i + 1 < len) {
        current += input[i + 1];
        i += 2;
        continue;
      }

      current += c;
      i++;
    }

    flushSegment();
    tokens.push({ type: 'word', segments });
  }

  return { ok: true, tokens };
}
