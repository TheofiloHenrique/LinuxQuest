import { describe, expect, it } from 'vitest';
import { NAVIGATION_TRAIL } from '@/content/missions/navigation-and-files';
import { createMvpRegistry, executeLine, type TerminalCtx } from '@/features/terminal';
import { detectWhyError, evaluateMission } from './validator';

function runSequence(missionIndex: number, commands: string[]) {
  const mission = NAVIGATION_TRAIL.missions[missionIndex];
  if (!mission) throw new Error(`Missing mission at index ${missionIndex}`);

  const registry = createMvpRegistry();
  let ctx: TerminalCtx = {
    cwd: mission.initialCwd,
    env: { HOME: '/home/learner', USER: 'learner' },
    fs: mission.initialFs,
    history: [],
    user: 'learner',
  };

  let lastResult = undefined;
  for (const cmd of commands) {
    lastResult = executeLine(cmd, ctx, registry);
    ctx = {
      ...ctx,
      fs: lastResult.fs,
      cwd: lastResult.cwd,
      env: lastResult.env,
      history: [...ctx.history, cmd],
    };
  }

  return {
    mission,
    evalResult: evaluateMission(mission, {
      fs: ctx.fs,
      cwd: ctx.cwd,
      history: ctx.history,
      lastResult,
    }),
    lastResult,
  };
}

describe('mission validator and navigation trail', () => {
  it('starts every mission with at least one incomplete objective and valid sources', () => {
    for (const mission of NAVIGATION_TRAIL.missions) {
      expect(mission.sources.length).toBeGreaterThan(0);
      const initialEval = evaluateMission(mission, {
        fs: mission.initialFs,
        cwd: mission.initialCwd,
        history: [],
      });
      expect(initialEval.allCompleted).toBe(false);
    }
  });

  it('completes mission 1 (pwd) and does not complete on error command', () => {
    const errRun = runSequence(0, ['pwdd']);
    expect(errRun.evalResult.allCompleted).toBe(false);
    expect(errRun.lastResult && detectWhyError(errRun.lastResult)?.key).toBe('commandNotFound');

    const okRun = runSequence(0, ['pwd']);
    expect(okRun.evalResult.allCompleted).toBe(true);
  });

  it('completes mission 5 (mkdir) and detects File exists error', () => {
    const errRun = runSequence(4, ['mkdir Documents']);
    expect(errRun.evalResult.allCompleted).toBe(false);
    expect(errRun.lastResult && detectWhyError(errRun.lastResult)?.key).toBe('fileExists');

    const okRun = runSequence(4, ['mkdir projects', 'mkdir projects/linux']);
    expect(okRun.evalResult.allCompleted).toBe(true);
  });

  it('completes mission 8 (mv) and mission 10 (man + echo >)', () => {
    const mvRun = runSequence(7, ['mv draft.txt Documents/final.txt']);
    expect(mvRun.evalResult.allCompleted).toBe(true);

    const echoRun = runSequence(9, ['man echo', 'echo "Linux Quest" > hello.txt']);
    expect(echoRun.evalResult.allCompleted).toBe(true);
  });
});
