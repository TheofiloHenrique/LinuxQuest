import { describe, expect, it } from 'vitest';
import { decodeProgressCode, encodeProgressCode, parseProgressJson } from './codec';
import { computeEarnedBadges, getLevelInfo, updateStreak } from './gamification';
import { createDefaultProgress, migrateProgress } from './migrations';
import { CURRENT_SCHEMA_VERSION, ProgressImportError } from './types';

describe('progress store, migrations, and codec', () => {
  it('migrates valid schema v1 data and rejects newer versions', () => {
    const base = createDefaultProgress('2026-01-01T00:00:00.000Z');
    base.xp = 120;
    base.completedMissions['where-am-i'] = {
      completedAt: '2026-01-01T00:05:00.000Z',
      hintsUsed: 1,
    };

    const migrated = migrateProgress(base);
    expect(migrated.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(migrated.xp).toBe(120);
    expect(migrated.completedMissions['where-am-i']?.hintsUsed).toBe(1);

    expect(() => migrateProgress({ schemaVersion: CURRENT_SCHEMA_VERSION + 1 })).toThrow(
      ProgressImportError,
    );
    try {
      migrateProgress({ schemaVersion: CURRENT_SCHEMA_VERSION + 1 });
    } catch (err) {
      expect((err as ProgressImportError).code).toBe('incompatible_version');
    }
  });

  it('encodes and decodes progress codes with checksum verification', async () => {
    const data = createDefaultProgress('2026-01-01T00:00:00.000Z');
    data.xp = 75;
    data.badges = ['first-steps'];

    const code = await encodeProgressCode(data);
    const decoded = await decodeProgressCode(code);
    expect(decoded.xp).toBe(75);
    expect(decoded.badges).toEqual(['first-steps']);

    const tampered = `${code.slice(0, -1)}${code.endsWith('a') ? 'b' : 'a'}`;
    await expect(decodeProgressCode(tampered)).rejects.toMatchObject({
      code: 'checksum_mismatch',
    });

    await expect(decodeProgressCode('invalid-code')).rejects.toMatchObject({
      code: 'invalid_format',
    });
  });

  it('validates JSON imports and rejects malformed JSON', () => {
    expect(() => parseProgressJson('{bad json')).toThrow(ProgressImportError);
    const valid = parseProgressJson(JSON.stringify(createDefaultProgress()));
    expect(valid.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
  });

  it('computes levels, badges, and gentle streaks accurately', () => {
    expect(getLevelInfo(0)).toEqual({
      level: 1,
      currentLevelXp: 0,
      nextLevelXp: 100,
      progressPercent: 0,
    });
    expect(getLevelInfo(145)).toEqual({
      level: 2,
      currentLevelXp: 45,
      nextLevelXp: 100,
      progressPercent: 45,
    });

    const p = createDefaultProgress();
    p.completedMissions['where-am-i'] = { completedAt: '2026-01-01T00:00:00Z', hintsUsed: 0 };
    expect(computeEarnedBadges(p)).toContain('first-steps');

    const s1 = updateStreak({ current: 0, lastActiveDate: null }, '2026-01-10');
    expect(s1).toEqual({ current: 1, lastActiveDate: '2026-01-10' });
    const s2 = updateStreak(s1, '2026-01-11');
    expect(s2).toEqual({ current: 2, lastActiveDate: '2026-01-11' });
    const s3 = updateStreak(s2, '2026-01-15');
    expect(s3).toEqual({ current: 1, lastActiveDate: '2026-01-15' });
  });
});
