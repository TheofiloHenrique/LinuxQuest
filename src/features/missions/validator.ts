import type { ExecutionResult } from '@/features/terminal';
import type { MissionDefinition, MissionEvalContext } from './types';

export interface MissionEvaluation {
  completedIds: string[];
  allCompleted: boolean;
}

export type WhyErrorKey =
  | 'commandNotFound'
  | 'noSuchFileOrDir'
  | 'isDirectory'
  | 'notDirectory'
  | 'fileExists'
  | 'missingOperand'
  | 'unsupportedOption';

export interface WhyErrorInfo {
  key: WhyErrorKey;
  manualUrl: string;
}

export function evaluateMission(
  mission: MissionDefinition,
  ctx: MissionEvalContext,
): MissionEvaluation {
  const completedIds: string[] = [];

  for (const objective of mission.objectives) {
    if (objective.check(ctx)) {
      completedIds.push(objective.id);
    }
  }

  return {
    completedIds,
    allCompleted: completedIds.length === mission.objectives.length,
  };
}

export function detectWhyError(result: ExecutionResult): WhyErrorInfo | null {
  if (result.notices.length > 0) {
    return {
      key: 'unsupportedOption',
      manualUrl: 'https://www.gnu.org/software/coreutils/manual/',
    };
  }

  const err = result.stderr;
  if (!err) {
    return null;
  }

  if (err.includes('command not found')) {
    return {
      key: 'commandNotFound',
      manualUrl:
        'https://www.gnu.org/software/bash/manual/html_node/Command-Search-and-Execution.html',
    };
  }

  if (err.includes('No such file or directory')) {
    return {
      key: 'noSuchFileOrDir',
      manualUrl: 'https://www.gnu.org/software/coreutils/manual/',
    };
  }

  if (err.includes('Is a directory') || err.includes('omitting directory')) {
    return {
      key: 'isDirectory',
      manualUrl: 'https://www.gnu.org/software/coreutils/manual/',
    };
  }

  if (err.includes('Not a directory')) {
    return {
      key: 'notDirectory',
      manualUrl: 'https://www.gnu.org/software/bash/manual/html_node/Bourne-Shell-Builtins.html',
    };
  }

  if (err.includes('File exists')) {
    return {
      key: 'fileExists',
      manualUrl: 'https://www.gnu.org/software/coreutils/manual/html_node/mkdir-invocation.html',
    };
  }

  if (err.includes('missing') && err.includes('operand')) {
    return {
      key: 'missingOperand',
      manualUrl: 'https://www.gnu.org/software/coreutils/manual/',
    };
  }

  return null;
}
