import {
  CURRENT_SCHEMA_VERSION,
  ProgressImportError,
  type CompletedMissionEntry,
  type ProgressData,
  type SupportedLocale,
} from './types';

function detectDefaultLocale(): SupportedLocale {
  if (typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('pt')) {
    return 'pt-BR';
  }
  return 'en-US';
}

export function createDefaultProgress(now = new Date().toISOString()): ProgressData {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    createdAt: now,
    updatedAt: now,
    xp: 0,
    completedMissions: {},
    badges: [],
    streak: {
      current: 0,
      lastActiveDate: null,
    },
    settings: {
      locale: detectDefaultLocale(),
      reduceEffects: false,
      terminalFontSize: 15,
    },
  };
}

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function clampFontSize(size: unknown): number {
  if (typeof size !== 'number' || Number.isNaN(size)) return 15;
  return Math.min(20, Math.max(14, Math.round(size)));
}

export function migrateProgress(raw: unknown): ProgressData {
  if (!isRecord(raw)) {
    throw new ProgressImportError('invalid_format', 'Progress data must be an object.');
  }

  const version = raw['schemaVersion'];
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    throw new ProgressImportError('invalid_format', 'Missing or invalid schemaVersion.');
  }

  if (version > CURRENT_SCHEMA_VERSION) {
    throw new ProgressImportError(
      'incompatible_version',
      `Unsupported schemaVersion ${version} (current: ${CURRENT_SCHEMA_VERSION}).`,
    );
  }

  const defaults = createDefaultProgress();

  const xpRaw = raw['xp'];
  const xp =
    typeof xpRaw === 'number' && Number.isFinite(xpRaw) && xpRaw >= 0 ? Math.floor(xpRaw) : 0;

  const completedMissions: Record<string, CompletedMissionEntry> = {};
  if (isRecord(raw['completedMissions'])) {
    for (const [id, entry] of Object.entries(raw['completedMissions'])) {
      if (isRecord(entry) && typeof entry['completedAt'] === 'string') {
        const hintsUsed =
          typeof entry['hintsUsed'] === 'number' && entry['hintsUsed'] >= 0
            ? Math.floor(entry['hintsUsed'])
            : 0;
        completedMissions[id] = {
          completedAt: entry['completedAt'],
          hintsUsed,
        };
      }
    }
  }

  const badges: string[] = Array.isArray(raw['badges'])
    ? raw['badges'].filter((b): b is string => typeof b === 'string')
    : [];

  const streakRaw = isRecord(raw['streak']) ? raw['streak'] : {};
  const currentStreak =
    typeof streakRaw['current'] === 'number' && streakRaw['current'] >= 0
      ? Math.floor(streakRaw['current'])
      : 0;
  const lastActiveDate =
    typeof streakRaw['lastActiveDate'] === 'string' ? streakRaw['lastActiveDate'] : null;

  const settingsRaw = isRecord(raw['settings']) ? raw['settings'] : {};
  const locale: SupportedLocale =
    settingsRaw['locale'] === 'pt-BR' || settingsRaw['locale'] === 'en-US'
      ? settingsRaw['locale']
      : defaults.settings.locale;

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    createdAt: typeof raw['createdAt'] === 'string' ? raw['createdAt'] : defaults.createdAt,
    updatedAt: typeof raw['updatedAt'] === 'string' ? raw['updatedAt'] : defaults.updatedAt,
    xp,
    completedMissions,
    badges: Array.from(new Set(badges)),
    streak: {
      current: currentStreak,
      lastActiveDate,
    },
    settings: {
      locale,
      reduceEffects: Boolean(settingsRaw['reduceEffects']),
      terminalFontSize: clampFontSize(settingsRaw['terminalFontSize']),
    },
  };
}
