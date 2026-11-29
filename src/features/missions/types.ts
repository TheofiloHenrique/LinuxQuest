import type { ExecutionResult, VFSState } from '@/features/terminal';

export interface MissionSource {
  title: string;
  url: string;
  section: string;
}

export interface MissionEvalContext {
  fs: VFSState;
  cwd: string;
  history: string[];
  lastResult?: ExecutionResult;
}

export interface MissionObjective {
  id: string;
  check: (ctx: MissionEvalContext) => boolean;
}

export interface MissionDefinition {
  id: string;
  trail: string;
  order: number;
  xp: number;
  commands: string[];
  initialCwd: string;
  initialFs: VFSState;
  objectives: MissionObjective[];
  sources: MissionSource[];
  verifiedOn: string;
}

export interface TrailDefinition {
  id: string;
  order: number;
  locked?: boolean;
  missions: MissionDefinition[];
}
