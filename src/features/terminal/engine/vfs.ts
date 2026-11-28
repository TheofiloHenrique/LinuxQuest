import type { VFSDir, VFSFile, VFSNode, VFSState } from './types';

export const DEFAULT_MTIME = 1700000000000;

export function createFile(
  name: string,
  content = '',
  owner = 'learner',
  permissions = 0o644,
  mtime = DEFAULT_MTIME,
): VFSFile {
  return {
    type: 'file',
    name,
    content,
    owner,
    permissions,
    mtime,
  };
}

export function createDir(
  name: string,
  children: Record<string, VFSNode> = {},
  owner = 'learner',
  permissions = 0o755,
  mtime = DEFAULT_MTIME,
): VFSDir {
  return {
    type: 'dir',
    name,
    children,
    owner,
    permissions,
    mtime,
  };
}

export function createDefaultVfs(user = 'learner'): VFSState {
  return createDir(
    '/',
    {
      home: createDir(
        'home',
        {
          [user]: createDir(
            user,
            {
              Documents: createDir('Documents', {
                'welcome.txt': createFile(
                  'welcome.txt',
                  'Welcome to Linux Quest!\nType "man ls" or "pwd" to get started.\n',
                  user,
                ),
              }),
              Downloads: createDir('Downloads', {}, user),
              'notes.txt': createFile('notes.txt', 'Remember: pwd, ls, cd, cat, mkdir\n', user),
            },
            user,
          ),
        },
        'root',
      ),
      etc: createDir(
        'etc',
        {
          hostname: createFile('hostname', 'linux-quest\n', 'root'),
        },
        'root',
      ),
      tmp: createDir('tmp', {}, 'root', 0o777),
    },
    'root',
  );
}

/**
 * Normalizes a POSIX-like path against `cwd` and `home`, resolving `~`, `.`, `..`,
 * and duplicate/trailing slashes without touching any real filesystem.
 */
export function normalizePath(inputPath: string, cwd: string, home: string): string {
  let target = inputPath.trim();
  if (target === '') {
    return cwd;
  }

  if (target === '~') {
    target = home;
  } else if (target.startsWith('~/')) {
    target = `${home}/${target.slice(2)}`;
  }

  const combined = target.startsWith('/') ? target : `${cwd === '/' ? '' : cwd}/${target}`;
  const segments = combined.split('/');
  const stack: string[] = [];

  for (const segment of segments) {
    if (segment === '' || segment === '.') {
      continue;
    }
    if (segment === '..') {
      stack.pop();
      continue;
    }
    stack.push(segment);
  }

  return `/${stack.join('/')}`;
}

export function splitPath(absPath: string): { parent: string; base: string } {
  if (absPath === '/') {
    return { parent: '/', base: '/' };
  }
  const idx = absPath.lastIndexOf('/');
  if (idx <= 0) {
    return { parent: '/', base: absPath.slice(1) };
  }
  return {
    parent: absPath.slice(0, idx),
    base: absPath.slice(idx + 1),
  };
}

export function resolveNode(fs: VFSState, absPath: string): VFSNode | null {
  if (absPath === '/') {
    return fs;
  }

  const parts = absPath.split('/').filter(Boolean);
  let current: VFSNode = fs;

  for (const part of parts) {
    if (current.type !== 'dir') {
      return null;
    }
    const next: VFSNode | undefined = current.children[part];
    if (!next) {
      return null;
    }
    current = next;
  }

  return current;
}

export function setNode(fs: VFSState, absPath: string, node: VFSNode): VFSState {
  if (absPath === '/') {
    return node.type === 'dir' ? node : fs;
  }

  const parts = absPath.split('/').filter(Boolean);

  function update(dir: VFSDir, depth: number): VFSDir {
    const key = parts[depth];
    if (!key) {
      return dir;
    }

    if (depth === parts.length - 1) {
      const updatedNode = node.name === key ? node : { ...node, name: key };
      return {
        ...dir,
        children: {
          ...dir.children,
          [key]: updatedNode,
        },
      };
    }

    const child = dir.children[key];
    if (!child || child.type !== 'dir') {
      return dir;
    }

    return {
      ...dir,
      children: {
        ...dir.children,
        [key]: update(child, depth + 1),
      },
    };
  }

  return update(fs, 0);
}

export function removeNode(fs: VFSState, absPath: string): VFSState {
  if (absPath === '/') {
    return fs;
  }

  const parts = absPath.split('/').filter(Boolean);

  function remove(dir: VFSDir, depth: number): VFSDir {
    const key = parts[depth];
    if (!key) {
      return dir;
    }

    if (depth === parts.length - 1) {
      if (!(key in dir.children)) {
        return dir;
      }
      const nextChildren = { ...dir.children };
      delete nextChildren[key];
      return {
        ...dir,
        children: nextChildren,
      };
    }

    const child = dir.children[key];
    if (!child || child.type !== 'dir') {
      return dir;
    }

    return {
      ...dir,
      children: {
        ...dir.children,
        [key]: remove(child, depth + 1),
      },
    };
  }

  return remove(fs, 0);
}

export function cloneNode(node: VFSNode, newName?: string): VFSNode {
  const name = newName ?? node.name;
  if (node.type === 'file') {
    return { ...node, name };
  }

  const clonedChildren: Record<string, VFSNode> = {};
  for (const [key, child] of Object.entries(node.children)) {
    clonedChildren[key] = cloneNode(child);
  }
  return {
    ...node,
    name,
    children: clonedChildren,
  };
}

export function hasPermission(node: VFSNode, user: string, mode: 'r' | 'w' | 'x'): boolean {
  if (user === 'root') {
    return true;
  }

  const bit = mode === 'r' ? 4 : mode === 'w' ? 2 : 1;
  if (node.owner === user) {
    return ((node.permissions >> 6) & bit) !== 0;
  }
  return (node.permissions & bit) !== 0;
}

export function getByteSize(content: string): number {
  return new TextEncoder().encode(content).length;
}
