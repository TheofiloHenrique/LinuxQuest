import { createDefaultVfs, createDir, createFile, resolveNode } from '@/features/terminal';
import type { MissionDefinition } from '@/features/missions/types';

function commandUsed(history: readonly string[], prefix: string): boolean {
  return history.some((entry) => {
    const trimmed = entry.trim();
    return trimmed === prefix || trimmed.startsWith(`${prefix} `);
  });
}

export const navigationMissionsPart1: MissionDefinition[] = [
  {
    id: 'where-am-i',
    trail: 'navigation-and-files',
    order: 1,
    xp: 20,
    commands: ['pwd'],
    initialCwd: '/home/learner',
    initialFs: createDefaultVfs('learner'),
    objectives: [
      {
        id: 'run-pwd',
        check: (ctx) => commandUsed(ctx.history, 'pwd'),
      },
    ],
    sources: [
      {
        title: 'GNU Coreutils manual',
        url: 'https://www.gnu.org/software/coreutils/manual/html_node/pwd-invocation.html',
        section: 'pwd invocation',
      },
    ],
    verifiedOn: 'TODO(verify)',
  },
  {
    id: 'look-around',
    trail: 'navigation-and-files',
    order: 2,
    xp: 20,
    commands: ['ls'],
    initialCwd: '/home/learner',
    initialFs: createDefaultVfs('learner'),
    objectives: [
      {
        id: 'list-home',
        check: (ctx) => ctx.history.some((cmd) => cmd.trim() === 'ls'),
      },
      {
        id: 'list-documents',
        check: (ctx) => ctx.history.some((cmd) => /^ls\s+(~\/)?Documents\/?$/.test(cmd.trim())),
      },
    ],
    sources: [
      {
        title: 'GNU Coreutils manual',
        url: 'https://www.gnu.org/software/coreutils/manual/html_node/ls-invocation.html',
        section: 'ls invocation',
      },
    ],
    verifiedOn: 'TODO(verify)',
  },
  {
    id: 'step-inside',
    trail: 'navigation-and-files',
    order: 3,
    xp: 25,
    commands: ['cd', 'pwd'],
    initialCwd: '/home/learner',
    initialFs: createDefaultVfs('learner'),
    objectives: [
      {
        id: 'enter-documents',
        check: (ctx) => ctx.cwd === '/home/learner/Documents',
      },
      {
        id: 'confirm-pwd',
        check: (ctx) => ctx.cwd === '/home/learner/Documents' && commandUsed(ctx.history, 'pwd'),
      },
    ],
    sources: [
      {
        title: 'GNU Bash Reference Manual',
        url: 'https://www.gnu.org/software/bash/manual/html_node/Bourne-Shell-Builtins.html',
        section: 'Bourne Shell Builtins — cd',
      },
    ],
    verifiedOn: 'TODO(verify)',
  },
  {
    id: 'read-notes',
    trail: 'navigation-and-files',
    order: 4,
    xp: 25,
    commands: ['cat'],
    initialCwd: '/home/learner',
    initialFs: createDefaultVfs('learner'),
    objectives: [
      {
        id: 'read-notes-file',
        check: (ctx) => ctx.history.some((cmd) => /^cat\s+(~\/)?notes\.txt$/.test(cmd.trim())),
      },
      {
        id: 'read-welcome-file',
        check: (ctx) =>
          ctx.history.some((cmd) => /^cat\s+(~\/)?Documents\/welcome\.txt$/.test(cmd.trim())),
      },
    ],
    sources: [
      {
        title: 'GNU Coreutils manual',
        url: 'https://www.gnu.org/software/coreutils/manual/html_node/cat-invocation.html',
        section: 'cat invocation',
      },
    ],
    verifiedOn: 'TODO(verify)',
  },
  {
    id: 'create-workspace',
    trail: 'navigation-and-files',
    order: 5,
    xp: 30,
    commands: ['mkdir'],
    initialCwd: '/home/learner',
    initialFs: createDir(
      '/',
      {
        home: createDir('home', {
          learner: createDir('learner', {
            Documents: createDir('Documents', {}),
            'notes.txt': createFile('notes.txt', 'Workspace setup\n'),
          }),
        }),
      },
      'root',
    ),
    objectives: [
      {
        id: 'create-projects',
        check: (ctx) => resolveNode(ctx.fs, '/home/learner/projects')?.type === 'dir',
      },
      {
        id: 'create-projects-linux',
        check: (ctx) => resolveNode(ctx.fs, '/home/learner/projects/linux')?.type === 'dir',
      },
    ],
    sources: [
      {
        title: 'GNU Coreutils manual',
        url: 'https://www.gnu.org/software/coreutils/manual/html_node/mkdir-invocation.html',
        section: 'mkdir invocation',
      },
    ],
    verifiedOn: 'TODO(verify)',
  },
];
