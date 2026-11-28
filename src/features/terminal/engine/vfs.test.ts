import { describe, expect, it } from 'vitest';
import {
  cloneNode,
  createDefaultVfs,
  createDir,
  createFile,
  hasPermission,
  normalizePath,
  removeNode,
  resolveNode,
  setNode,
  splitPath,
} from './vfs';

describe('vfs', () => {
  it('normalizes absolute, relative, dot, dot-dot, and home paths', () => {
    const cwd = '/home/learner/Documents';
    const home = '/home/learner';

    expect(normalizePath('~', cwd, home)).toBe('/home/learner');
    expect(normalizePath('~/Downloads', cwd, home)).toBe('/home/learner/Downloads');
    expect(normalizePath('.', cwd, home)).toBe('/home/learner/Documents');
    expect(normalizePath('..', cwd, home)).toBe('/home/learner');
    expect(normalizePath('../..', cwd, home)).toBe('/home');
    expect(normalizePath('../../../..', cwd, home)).toBe('/');
    expect(normalizePath('/etc//hostname/', cwd, home)).toBe('/etc/hostname');
    expect(normalizePath('notes.txt', home, home)).toBe('/home/learner/notes.txt');
  });

  it('splits parent and base paths cleanly', () => {
    expect(splitPath('/')).toEqual({ parent: '/', base: '/' });
    expect(splitPath('/home')).toEqual({ parent: '/', base: 'home' });
    expect(splitPath('/home/learner/notes.txt')).toEqual({
      parent: '/home/learner',
      base: 'notes.txt',
    });
  });

  it('resolves existing and missing nodes', () => {
    const fs = createDefaultVfs();

    expect(resolveNode(fs, '/')?.type).toBe('dir');
    expect(resolveNode(fs, '/home/learner/notes.txt')?.type).toBe('file');
    expect(resolveNode(fs, '/home/learner/missing')).toBeNull();
    expect(resolveNode(fs, '/home/learner/notes.txt/child')).toBeNull();
  });

  it('updates and removes nodes immutably', () => {
    const fs = createDefaultVfs();
    const added = setNode(fs, '/home/learner/todo.txt', createFile('todo.txt', 'learn linux'));

    expect(resolveNode(fs, '/home/learner/todo.txt')).toBeNull();
    expect(resolveNode(added, '/home/learner/todo.txt')).toMatchObject({
      type: 'file',
      name: 'todo.txt',
      content: 'learn linux',
    });

    const removed = removeNode(added, '/home/learner/todo.txt');
    expect(resolveNode(removed, '/home/learner/todo.txt')).toBeNull();
    expect(resolveNode(added, '/home/learner/todo.txt')).not.toBeNull();
  });

  it('deep-clones directories without sharing references', () => {
    const original = createDir('docs', {
      'a.txt': createFile('a.txt', 'hello'),
    });
    const copy = cloneNode(original, 'docs-copy');

    expect(copy.type).toBe('dir');
    if (copy.type === 'dir') {
      expect(copy.name).toBe('docs-copy');
      expect(copy.children['a.txt']).not.toBe(original.children['a.txt']);
    }
  });

  it('checks owner and other permissions accurately', () => {
    const secret = createFile('secret.txt', 'top', 'root', 0o600);
    expect(hasPermission(secret, 'root', 'r')).toBe(true);
    expect(hasPermission(secret, 'learner', 'r')).toBe(false);
    expect(hasPermission(secret, 'learner', 'w')).toBe(false);

    const shared = createFile('public.txt', 'hi', 'root', 0o644);
    expect(hasPermission(shared, 'learner', 'r')).toBe(true);
    expect(hasPermission(shared, 'learner', 'w')).toBe(false);
  });
});
