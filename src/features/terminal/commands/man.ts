import type { Command } from '../engine/types';
import { CURATED_MAN_PAGES } from './manPages';

export const manCommand: Command = {
  name: 'man',
  supportedOptions: [],
  run: (ctx, args) => {
    const topic = args[0];
    if (!topic) {
      return {
        stdout: '',
        stderr: "What manual page do you want?\nFor example, try 'man man'.",
        exitCode: 1,
        fs: ctx.fs,
      };
    }

    const page = CURATED_MAN_PAGES[topic];
    if (!page) {
      return {
        stdout: '',
        // TODO(verify): confirm exit code 16 on man-db for missing manual entry
        stderr: `No manual entry for ${topic}`,
        exitCode: 16,
        fs: ctx.fs,
      };
    }

    const output = [
      'NAME',
      `    ${page.name}`,
      '',
      'SYNOPSIS',
      `    ${page.synopsis}`,
      '',
      'DESCRIPTION',
      `    ${page.description}`,
      '',
      'EXAMPLES',
      ...page.examples.map((ex) => `    ${ex}`),
      '',
      'SOURCE (Linux Quest curated page)',
      `    ${page.sourceTitle}`,
      `    ${page.sourceUrl}`,
      '',
    ].join('\n');

    return {
      stdout: output,
      stderr: '',
      exitCode: 0,
      fs: ctx.fs,
    };
  },
};
