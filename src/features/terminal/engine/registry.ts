import type { Command } from './types';

export type CommandRegistry = Map<string, Command>;

export function createCommandRegistry(commands: readonly Command[]): CommandRegistry {
  const registry: CommandRegistry = new Map();
  for (const cmd of commands) {
    registry.set(cmd.name, cmd);
  }
  return registry;
}

/**
 * Checks CLI arguments for flags (`-x`, `-abc`, `--flag`) outside `supportedOptions`.
 * Stops checking after `--`.
 */
export function findUnsupportedOption(
  args: readonly string[],
  supportedOptions: readonly string[],
): string | null {
  const supported = new Set(supportedOptions);

  for (const arg of args) {
    if (arg === '--') {
      break;
    }
    if (arg.startsWith('--') && arg.length > 2) {
      if (!supported.has(arg)) {
        return arg;
      }
      continue;
    }
    if (arg.startsWith('-') && arg.length > 1) {
      if (supported.has(arg)) {
        continue;
      }
      for (const ch of arg.slice(1)) {
        const shortFlag = `-${ch}`;
        if (!supported.has(shortFlag)) {
          return shortFlag;
        }
      }
    }
  }

  return null;
}
