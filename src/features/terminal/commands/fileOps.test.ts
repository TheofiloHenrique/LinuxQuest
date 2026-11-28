import { describe, expect, it } from 'vitest';
import { executeLine } from '../engine/executor';
import type { TerminalCtx } from '../engine/types';
import { createDefaultVfs, resolveNode } from '../engine/vfs';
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

describe('file operation commands (mkdir, touch, cp, mv, rm)', () => {
  const registry = createMvpRegistry();

  it('mkdir creates directories and reports existing/missing parent errors', () => {
    const ctx = makeCtx();
    const ok = executeLine('mkdir "my projects"', ctx, registry);
    expect(ok.exitCode).toBe(0);
    expect(resolveNode(ok.fs, '/home/learner/my projects')?.type).toBe('dir');

    const exists = executeLine('mkdir Documents', ctx, registry);
    expect(exists.exitCode).toBe(1);
    expect(exists.stderr).toBe("mkdir: cannot create directory 'Documents': File exists");

    const noParent = executeLine('mkdir a/b', ctx, registry);
    expect(noParent.exitCode).toBe(1);
    expect(noParent.stderr).toBe("mkdir: cannot create directory 'a/b': No such file or directory");

    const unsupported = executeLine('mkdir -p a/b', ctx, registry);
    expect(unsupported.exitCode).toBe(2);
    expect(unsupported.notices[0]).toContain('-p');
  });

  it('touch creates empty files and updates mtime on existing files', () => {
    const ctx = makeCtx();
    const created = executeLine('touch todo.txt', ctx, registry);
    expect(created.exitCode).toBe(0);
    const node = resolveNode(created.fs, '/home/learner/todo.txt');
    expect(node).toMatchObject({ type: 'file', content: '' });

    const beforeMtime = node?.mtime ?? 0;
    const touched = executeLine('touch todo.txt', { ...ctx, fs: created.fs }, registry);
    expect(touched.exitCode).toBe(0);
    expect(resolveNode(touched.fs, '/home/learner/todo.txt')?.mtime).toBe(beforeMtime + 1);

    const missing = executeLine('touch', ctx, registry);
    expect(missing.exitCode).toBe(1);
    expect(missing.stderr).toBe('touch: missing file operand');
  });

  it('cp copies files to a new name or into a directory, and rejects directories without -r', () => {
    const ctx = makeCtx();
    const copied = executeLine('cp notes.txt notes-copy.txt', ctx, registry);
    expect(copied.exitCode).toBe(0);
    expect(resolveNode(copied.fs, '/home/learner/notes-copy.txt')).toMatchObject({
      type: 'file',
      content: 'Remember: pwd, ls, cd, cat, mkdir\n',
    });

    const intoDir = executeLine('cp notes.txt Documents', ctx, registry);
    expect(intoDir.exitCode).toBe(0);
    expect(resolveNode(intoDir.fs, '/home/learner/Documents/notes.txt')?.type).toBe('file');

    const dirErr = executeLine('cp Documents DocumentsCopy', ctx, registry);
    expect(dirErr.exitCode).toBe(1);
    expect(dirErr.stderr).toBe("cp: -r not specified; omitting directory 'Documents'");
  });

  it('mv renames and moves files/directories and prevents moving into itself', () => {
    const ctx = makeCtx();
    const renamed = executeLine('mv notes.txt readme.txt', ctx, registry);
    expect(renamed.exitCode).toBe(0);
    expect(resolveNode(renamed.fs, '/home/learner/notes.txt')).toBeNull();
    expect(resolveNode(renamed.fs, '/home/learner/readme.txt')?.type).toBe('file');

    const intoDir = executeLine('mv readme.txt ~/Downloads', { ...ctx, fs: renamed.fs }, registry);
    expect(intoDir.exitCode).toBe(0);
    expect(resolveNode(intoDir.fs, '/home/learner/Downloads/readme.txt')?.type).toBe('file');

    const selfErr = executeLine('mv Documents Documents/sub', ctx, registry);
    expect(selfErr.exitCode).toBe(1);
    expect(selfErr.stderr).toContain('subdirectory of itself');
  });

  it('rm removes files and refuses directories without -r', () => {
    const ctx = makeCtx();
    const removed = executeLine('rm notes.txt', ctx, registry);
    expect(removed.exitCode).toBe(0);
    expect(resolveNode(removed.fs, '/home/learner/notes.txt')).toBeNull();

    const dirErr = executeLine('rm Documents', ctx, registry);
    expect(dirErr.exitCode).toBe(1);
    expect(dirErr.stderr).toBe("rm: cannot remove 'Documents': Is a directory");

    const missingErr = executeLine('rm ghost.txt', ctx, registry);
    expect(missingErr.exitCode).toBe(1);
    expect(missingErr.stderr).toBe("rm: cannot remove 'ghost.txt': No such file or directory");
  });
});
