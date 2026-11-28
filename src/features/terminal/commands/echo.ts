import type { Command } from '../engine/types';

export const echoCommand: Command = {
  name: 'echo',
  supportedOptions: [],
  run: (ctx, args) => ({
    stdout: `${args.join(' ')}\n`,
    stderr: '',
    exitCode: 0,
    fs: ctx.fs,
  }),
};
