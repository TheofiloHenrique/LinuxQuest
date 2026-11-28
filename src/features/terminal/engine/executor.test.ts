import { describe, expect, it } from 'vitest';
import { executeLine } from './executor';
import { createCommandRegistry } from './registry';
import type { Command, TerminalCtx } from './types';
import { createDefaultVfs, resolveNode } from './vfs';

const echoStub: Command = {
  name: 'echo',
  supportedOptions: [],
  run: (ctx, args) => ({
    stdout: `${args.join(' ')}\n`,
    stderr: '',
    exitCode: 0,
    fs: ctx.fs,
  }),
};

const upperStub: Command = {
  name: 'upper',
  supportedOptions: [],
  run: (ctx, _args, stdin) => ({
    stdout: stdin.toUpperCase(),
    stderr: '',
    exitCode: 0,
    fs: ctx.fs,
  }),
};

function makeCtx(): TerminalCtx {
  return {
    cwd: '/home/learner',
    env: { HOME: '/home/learner', USER: 'learner' },
    fs: createDefaultVfs('learner'),
    history: [],
    user: 'learner',
  };
}

describe('executor', () => {
  const registry = createCommandRegistry([echoStub, upperStub]);

  it('returns exitCode 0 on empty input', () => {
    const res = executeLine('   ', makeCtx(), registry);
    expect(res.exitCode).toBe(0);
    expect(res.stdout).toBe('');
    expect(res.stderr).toBe('');
  });

  it('reports GNU-style error for unknown commands', () => {
    const res = executeLine('foobar', makeCtx(), registry);
    expect(res.exitCode).toBe(127);
    expect(res.stderr).toBe('bash: foobar: command not found');
  });

  it('reports a distinct Linux Quest notice for unsupported options', () => {
    const res = executeLine('echo -e hello', makeCtx(), registry);
    expect(res.exitCode).toBe(2);
    expect(res.stderr).toBe('');
    expect(res.notices).toHaveLength(1);
    expect(res.notices[0]).toContain('-e');
  });

  it('pipes stdout to next command stdin and redirects > and >> immutably', () => {
    const ctx = makeCtx();
    const res1 = executeLine('echo hello | upper > greeting.txt', ctx, registry);
    expect(res1.exitCode).toBe(0);
    expect(resolveNode(ctx.fs, '/home/learner/greeting.txt')).toBeNull();
    expect(resolveNode(res1.fs, '/home/learner/greeting.txt')).toMatchObject({
      type: 'file',
      content: 'HELLO\n',
    });

    const res2 = executeLine('echo world >> greeting.txt', { ...ctx, fs: res1.fs }, registry);
    expect(resolveNode(res2.fs, '/home/learner/greeting.txt')).toMatchObject({
      type: 'file',
      content: 'HELLO\nworld\n',
    });
  });
});
