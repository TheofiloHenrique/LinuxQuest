import { createCommandRegistry } from '../engine/registry';
import type { Command } from '../engine/types';
import { catCommand } from './cat';
import { cdCommand } from './cd';
import { cpCommand } from './cp';
import { echoCommand } from './echo';
import { lsCommand } from './ls';
import { manCommand } from './man';
import { mkdirCommand } from './mkdir';
import { mvCommand } from './mv';
import { pwdCommand } from './pwd';
import { rmCommand } from './rm';
import { touchCommand } from './touch';

export const MVP_COMMANDS: readonly Command[] = [
  pwdCommand,
  lsCommand,
  cdCommand,
  catCommand,
  mkdirCommand,
  touchCommand,
  cpCommand,
  mvCommand,
  rmCommand,
  echoCommand,
  manCommand,
];

export function createMvpRegistry() {
  return createCommandRegistry(MVP_COMMANDS);
}

export {
  catCommand,
  cdCommand,
  cpCommand,
  echoCommand,
  lsCommand,
  manCommand,
  mkdirCommand,
  mvCommand,
  pwdCommand,
  rmCommand,
  touchCommand,
};
