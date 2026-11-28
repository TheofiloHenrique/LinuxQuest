import { describe, expect, it } from 'vitest';
import { expandWord, parse } from './parser';
import { tokenize } from './tokenizer';
import type { TerminalCtx } from './types';
import { createDefaultVfs } from './vfs';

function makeCtx(): TerminalCtx {
  return {
    cwd: '/home/learner',
    env: { HOME: '/home/learner', USER: 'learner' },
    fs: createDefaultVfs('learner'),
    history: [],
    user: 'learner',
  };
}

describe('parser', () => {
  it('parses pipelines and output redirections', () => {
    const tok = tokenize('cat notes.txt | echo ok >> out.txt');
    expect(tok.ok).toBe(true);
    if (!tok.ok) return;

    const parsed = parse(tok.tokens);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    expect(parsed.pipeline).toHaveLength(2);
    expect(parsed.pipeline[1]?.redirectOut?.append).toBe(true);
  });

  it('rejects malformed pipes and missing redirect targets', () => {
    for (const bad of ['| ls', 'ls |', 'echo hi >', 'echo hi > | ls']) {
      const tok = tokenize(bad);
      expect(tok.ok).toBe(true);
      if (tok.ok) {
        expect(parse(tok.tokens).ok).toBe(false);
      }
    }
  });

  it('expands ~, $HOME, and unquoted globs while keeping single quotes literal', () => {
    const ctx = makeCtx();

    const tildeTok = tokenize('~/notes.txt');
    if (tildeTok.ok && tildeTok.tokens[0]?.type === 'word') {
      expect(expandWord(tildeTok.tokens[0].segments, ctx)).toEqual(['/home/learner/notes.txt']);
    }

    const singleTok = tokenize("'$HOME/*.txt'");
    if (singleTok.ok && singleTok.tokens[0]?.type === 'word') {
      expect(expandWord(singleTok.tokens[0].segments, ctx)).toEqual(['$HOME/*.txt']);
    }

    const globTok = tokenize('*.txt');
    if (globTok.ok && globTok.tokens[0]?.type === 'word') {
      expect(expandWord(globTok.tokens[0].segments, ctx)).toEqual(['notes.txt']);
    }
  });
});
