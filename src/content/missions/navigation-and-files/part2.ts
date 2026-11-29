import { createDir, createFile, resolveNode } from '@/features/terminal';
import type { MissionDefinition } from '@/features/missions/types';

export const navigationMissionsPart2: MissionDefinition[] = [
  {
    id: 'empty-files',
    trail: 'navigation-and-files',
    order: 6,
    xp: 30,
    commands: ['touch'],
    initialCwd: '/home/learner',
    initialFs: createDir(
      '/',
      {
        home: createDir('home', {
          learner: createDir('learner', {
            projects: createDir('projects', {}),
          }),
        }),
      },
      'root',
    ),
    objectives: [
      {
        id: 'create-todo',
        check: (ctx) => resolveNode(ctx.fs, '/home/learner/projects/todo.txt')?.type === 'file',
      },
      {
        id: 'create-log',
        check: (ctx) => resolveNode(ctx.fs, '/home/learner/projects/log.txt')?.type === 'file',
      },
    ],
    sources: [
      {
        title: 'GNU Coreutils manual',
        url: 'https://www.gnu.org/software/coreutils/manual/html_node/touch-invocation.html',
        section: 'touch invocation',
      },
    ],
    verifiedOn: 'TODO(verify)',
  },
  {
    id: 'safe-copy',
    trail: 'navigation-and-files',
    order: 7,
    xp: 35,
    commands: ['cp'],
    initialCwd: '/home/learner',
    initialFs: createDir(
      '/',
      {
        home: createDir('home', {
          learner: createDir('learner', {
            Documents: createDir('Documents', {}),
            'notes.txt': createFile('notes.txt', 'Important Linux notes\n'),
          }),
        }),
      },
      'root',
    ),
    objectives: [
      {
        id: 'copy-backup',
        check: (ctx) => {
          const orig = resolveNode(ctx.fs, '/home/learner/notes.txt');
          const copy = resolveNode(ctx.fs, '/home/learner/notes-backup.txt');
          return orig?.type === 'file' && copy?.type === 'file' && copy.content === orig.content;
        },
      },
      {
        id: 'copy-into-documents',
        check: (ctx) => resolveNode(ctx.fs, '/home/learner/Documents/notes.txt')?.type === 'file',
      },
    ],
    sources: [
      {
        title: 'GNU Coreutils manual',
        url: 'https://www.gnu.org/software/coreutils/manual/html_node/cp-invocation.html',
        section: 'cp invocation',
      },
    ],
    verifiedOn: 'TODO(verify)',
  },
  {
    id: 'rename-and-move',
    trail: 'navigation-and-files',
    order: 8,
    xp: 35,
    commands: ['mv'],
    initialCwd: '/home/learner',
    initialFs: createDir(
      '/',
      {
        home: createDir('home', {
          learner: createDir('learner', {
            Documents: createDir('Documents', {}),
            'draft.txt': createFile('draft.txt', 'Final report content\n'),
          }),
        }),
      },
      'root',
    ),
    objectives: [
      {
        id: 'remove-draft',
        check: (ctx) => resolveNode(ctx.fs, '/home/learner/draft.txt') === null,
      },
      {
        id: 'move-final-to-documents',
        check: (ctx) => {
          const node = resolveNode(ctx.fs, '/home/learner/Documents/final.txt');
          return node?.type === 'file' && node.content === 'Final report content\n';
        },
      },
    ],
    sources: [
      {
        title: 'GNU Coreutils manual',
        url: 'https://www.gnu.org/software/coreutils/manual/html_node/mv-invocation.html',
        section: 'mv invocation',
      },
    ],
    verifiedOn: 'TODO(verify)',
  },
  {
    id: 'clean-up',
    trail: 'navigation-and-files',
    order: 9,
    xp: 35,
    commands: ['rm'],
    initialCwd: '/home/learner',
    initialFs: createDir(
      '/',
      {
        home: createDir('home', {
          learner: createDir('learner', {
            'keep.txt': createFile('keep.txt', 'Keep this file!\n'),
            'temp.txt': createFile('temp.txt', 'Temporary\n'),
            'old.log': createFile('old.log', 'Old log\n'),
          }),
        }),
      },
      'root',
    ),
    objectives: [
      {
        id: 'remove-temp-and-old',
        check: (ctx) =>
          resolveNode(ctx.fs, '/home/learner/temp.txt') === null &&
          resolveNode(ctx.fs, '/home/learner/old.log') === null,
      },
      {
        id: 'keep-important-file',
        check: (ctx) => resolveNode(ctx.fs, '/home/learner/keep.txt')?.type === 'file',
      },
    ],
    sources: [
      {
        title: 'GNU Coreutils manual',
        url: 'https://www.gnu.org/software/coreutils/manual/html_node/rm-invocation.html',
        section: 'rm invocation',
      },
    ],
    verifiedOn: 'TODO(verify)',
  },
  {
    id: 'echo-and-manual',
    trail: 'navigation-and-files',
    order: 10,
    xp: 50,
    commands: ['man', 'echo'],
    initialCwd: '/home/learner',
    initialFs: createDir(
      '/',
      {
        home: createDir('home', {
          learner: createDir('learner', {}),
        }),
      },
      'root',
    ),
    objectives: [
      {
        id: 'check-man-echo',
        check: (ctx) => ctx.history.some((cmd) => /^man\s+echo$/.test(cmd.trim())),
      },
      {
        id: 'write-hello-file',
        check: (ctx) => {
          const node = resolveNode(ctx.fs, '/home/learner/hello.txt');
          return node?.type === 'file' && node.content.trim() === 'Linux Quest';
        },
      },
    ],
    sources: [
      {
        title: 'Linux man-pages — man(1)',
        url: 'https://man7.org/linux/man-pages/man1/man.1.html',
        section: 'NAME / DESCRIPTION',
      },
      {
        title: 'GNU Coreutils manual',
        url: 'https://www.gnu.org/software/coreutils/manual/html_node/echo-invocation.html',
        section: 'echo invocation',
      },
    ],
    verifiedOn: 'TODO(verify)',
  },
];
