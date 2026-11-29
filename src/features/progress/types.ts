export const CURRENT_SCHEMA_VERSION = 1;

export type SupportedLocale = 'pt-BR' | 'en-US';

export interface CompletedMissionEntry {
  completedAt: string;
  hintsUsed: number;
}

export interface ProgressSettings {
  locale: SupportedLocale;
  reduceEffects: boolean;
  terminalFontSize: number;
}

export interface ProgressStreak {
  current: number;
  lastActiveDate: string | null;
}

export interface ProgressData {
  schemaVersion: number;
  createdAt: string;
  updatedAt: string;
  xp: number;
  completedMissions: Record<string, CompletedMissionEntry>;
  badges: string[];
  streak: ProgressStreak;
  settings: ProgressSettings;
}

export type ProgressImportErrorCode =
  'invalid_format' | 'incompatible_version' | 'checksum_mismatch';

export class ProgressImportError extends Error {
  readonly code: ProgressImportErrorCode;

  constructor(code: ProgressImportErrorCode, message: string) {
    super(message);
    this.name = 'ProgressImportError';
    this.code = code;
  }
}
