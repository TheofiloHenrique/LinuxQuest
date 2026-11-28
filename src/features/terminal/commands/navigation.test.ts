import { describe, expect, it } from 'vitest';
import { executeLine } from '../engine/executor';
import type { TerminalCtx } from '../engine/types';
import { createDefaultVfs } from '../engine/vfs';
import { createMvpRegistry } from './index';

function makeCtx(): TerminalCtx {
  return {
    cwd: '/home/learner',
    env: { HOME: '/home/learner', USER: 'learner' },
    fs: createDefaultVfs('learner'),
    history: [],
    user: 'learner',
  };
}

describe('navigation, inspection, echo, and man commands', () => {
  const registry = createMvpRegistry();

  it('pwd prints current working directory', () => {
    const res = executeLine('pwd', makeCtx(), registry);
    expect(res.exitCode).toBe(0);
    expect(res.stdout).toBe('/home/learner\n');
  });

  it('ls lists current directory, targets, and reports missing files in GNU format', () => {
    const ctx = makeCtx();
    const rootList = executeLine('ls', ctx, registry);
    expect(rootList.exitCode).toBe(0);
    expect(rootList.stdout).toBe('Documents  Downloads  notes.txt\n');

    const docsList = executeLine('ls Documents', ctx, registry);
    expect(docsList.exitCode).toBe(0);
    expect(docsList.stdout).toBe('welcome.txt\n');

    const missing = executeLine('ls docs', ctx, registry);
    expect(missing.exitCode).toBe(2);
    expect(missing.stderr).toBe("ls: cannot access 'docs': No such file or directory");

    const unsupported = executeLine('ls -la', ctx, registry);
    expect(unsupported.exitCode).toBe(2);
    expect(unsupported.notices[0]).toContain('-l');
  });

  it('cd navigates relative, dot-dot, absolute, and home paths', () => {
    let ctx = makeCtx();

    const toDocs = executeLine('cd Documents', ctx, registry);
    expect(toDocs.exitCode).toBe(0);
    expect(toDocs.cwd).toBe('/home/learner/Documents');

    ctx = { ...ctx, cwd: toDocs.cwd };
    const up = executeLine('cd ..', ctx, registry);
    expect(up.exitCode).toBe(0);
    expect(up.cwd).toBe('/home/learner');

    const toEtc = executeLine('cd /etc', ctx, registry);
    expect(toEtc.exitCode).toBe(0);
    expect(toEtc.cwd).toBe('/etc');

    ctx = { ...ctx, cwd: toEtc.cwd };
    const backHome = executeLine('cd', ctx, registry);
    expect(backHome.exitCode).toBe(0);
    expect(backHome.cwd).toBe('/home/learner');

    ctx = { ...ctx, cwd: backHome.cwd };
    const notDir = executeLine('cd notes.txt', ctx, registry);
    expect(notDir.exitCode).toBe(1);
    expect(notDir.stderr).toBe('bash: cd: notes.txt: Not a directory');

    const missing = executeLine('cd nope', ctx, registry);
    expect(missing.exitCode).toBe(1);
    expect(missing.stderr).toBe('bash: cd: nope: No such file or directory');
  });

  it('cat prints file contents, supports stdin pipe, and reports directory/missing errors', () => {
    const ctx = makeCtx();

    const fileRes = executeLine('cat notes.txt', ctx, registry);
    expect(fileRes.exitCode).toBe(0);
    expect(fileRes.stdout).toContain('pwd, ls, cd, cat, mkdir');

    const pipeRes = executeLine('echo "piped text" | cat', ctx, registry);
    expect(pipeRes.exitCode).toBe(0);
    expect(pipeRes.stdout).toBe('piped text\n');

    const dirRes = executeLine('cat Documents', ctx, registry);
    expect(dirRes.exitCode).toBe(1);
    expect(dirRes.stderr).toBe('cat: Documents: Is a directory');

    const missingRes = executeLine('cat missing.txt', ctx, registry);
    expect(missingRes.exitCode).toBe(1);
    expect(missingRes.stderr).toBe('cat: missing.txt: No such file or directory');
  });

  it('echo expands variables and handles quotes', () => {
    const res = executeLine(`echo "Home is $HOME" '$HOME'`, makeCtx(), registry);
    expect(res.exitCode).toBe(0);
    expect(res.stdout).toBe('Home is /home/learner $HOME\n');
  });

  it('man displays curated pages with official sources and handles missing entries', () => {
    const ok = executeLine('man ls', makeCtx(), registry);
    expect(ok.exitCode).toBe(0);
    expect(ok.stdout).toContain('GNU Coreutils manual');
    expect(ok.stdout).toContain('https://www.gnu.org/software/coreutils/manual/');

    const missing = executeLine('man nonexistent', makeCtx(), registry);
    expect(missing.exitCode).toBe(16);
    expect(missing.stderr).toBe('No manual entry for nonexistent');

    const noArg = executeLine('man', makeCtx(), registry);
    expect(noArg.exitCode).toBe(1);
  });
});
