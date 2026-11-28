import { describe, expect, it } from 'vitest';
import { tokenize } from './tokenizer';

describe('tokenizer', () => {
  it('splits simple words and preserves single/double quotes', () => {
    const res = tokenize(`echo 'hello world' "my $HOME" plain`);
    expect(res).toEqual({
      ok: true,
      tokens: [
        { type: 'word', segments: [{ value: 'echo', quoted: 'none' }] },
        { type: 'word', segments: [{ value: 'hello world', quoted: 'single' }] },
        { type: 'word', segments: [{ value: 'my $HOME', quoted: 'double' }] },
        { type: 'word', segments: [{ value: 'plain', quoted: 'none' }] },
      ],
    });
  });

  it('handles escaped spaces and quotes', () => {
    const res = tokenize(`cat my\\ file.txt "say \\"hi\\""`);
    expect(res).toEqual({
      ok: true,
      tokens: [
        { type: 'word', segments: [{ value: 'cat', quoted: 'none' }] },
        { type: 'word', segments: [{ value: 'my file.txt', quoted: 'none' }] },
        { type: 'word', segments: [{ value: 'say "hi"', quoted: 'double' }] },
      ],
    });
  });

  it('tokenizes pipes and redirections even without surrounding spaces', () => {
    const res = tokenize('cat notes.txt|echo hi>>out.txt');
    expect(res).toEqual({
      ok: true,
      tokens: [
        { type: 'word', segments: [{ value: 'cat', quoted: 'none' }] },
        { type: 'word', segments: [{ value: 'notes.txt', quoted: 'none' }] },
        { type: 'pipe' },
        { type: 'word', segments: [{ value: 'echo', quoted: 'none' }] },
        { type: 'word', segments: [{ value: 'hi', quoted: 'none' }] },
        { type: 'redirect_append' },
        { type: 'word', segments: [{ value: 'out.txt', quoted: 'none' }] },
      ],
    });
  });

  it('returns an error on unterminated quotes', () => {
    expect(tokenize(`echo "unclosed`).ok).toBe(false);
    expect(tokenize(`echo 'unclosed`).ok).toBe(false);
  });
});
