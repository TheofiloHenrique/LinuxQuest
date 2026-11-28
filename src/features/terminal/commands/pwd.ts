import type { Command } from '../engine/types';

export const pwdCommand: Command = {
  name: 'pwd',
  supportedOptions: [],
  run: (ctx) => ({
    stdout: `${ctx.cwd}\n`,
    stderr: '',
    exitCode: 0,
    fs: ctx.fs,
  }),
};
