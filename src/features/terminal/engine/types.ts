export interface VFSFile {
  type: 'file';
  name: string;
  content: string;
  owner: string;
  permissions: number;
  mtime: number;
}

export interface VFSDir {
  type: 'dir';
  name: string;
  children: Record<string, VFSNode>;
  owner: string;
  permissions: number;
  mtime: number;
}

export type VFSNode = VFSFile | VFSDir;

export type VFSState = VFSDir;

export interface TerminalCtx {
  cwd: string;
  env: Record<string, string>;
  fs: VFSState;
  history: string[];
  user: string;
}

export interface CommandResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  fs: VFSState;
  cwd?: string;
  env?: Record<string, string>;
  /** Distinct Linux Quest notice (e.g., command exists but option is not simulated yet). */
  notice?: string;
}

export interface ExecutionResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  fs: VFSState;
  cwd: string;
  env: Record<string, string>;
  notices: string[];
}

export interface Command {
  name: string;
  supportedOptions: readonly string[];
  run: (ctx: TerminalCtx, args: string[], stdin: string) => CommandResult;
}
