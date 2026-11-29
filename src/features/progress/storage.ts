import { del, get, set } from 'idb-keyval';
import { createDefaultProgress, migrateProgress } from './migrations';
import type { ProgressData } from './types';

const STORAGE_KEY = 'linux-quest-progress-v1';

export interface LoadProgressResult {
  data: ProgressData;
  storageAvailable: boolean;
}

export async function loadProgress(): Promise<LoadProgressResult> {
  try {
    const idbValue = await get<unknown>(STORAGE_KEY);
    if (idbValue !== undefined) {
      return { data: migrateProgress(idbValue), storageAvailable: true };
    }
  } catch {
    // Fall back to localStorage below
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw !== null) {
      return { data: migrateProgress(JSON.parse(raw)), storageAvailable: true };
    }
    // Probe write capability
    const probeKey = `${STORAGE_KEY}-probe`;
    window.localStorage.setItem(probeKey, '1');
    window.localStorage.removeItem(probeKey);
    return { data: createDefaultProgress(), storageAvailable: true };
  } catch {
    return { data: createDefaultProgress(), storageAvailable: false };
  }
}

export async function saveProgress(data: ProgressData): Promise<boolean> {
  let saved = false;
  try {
    await set(STORAGE_KEY, data);
    saved = true;
  } catch {
    // Fallback to localStorage
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    saved = true;
  } catch {
    // Ignore localStorage error if IndexedDB succeeded
  }

  return saved;
}

export async function clearProgress(): Promise<void> {
  try {
    await del(STORAGE_KEY);
  } catch {
    // Ignore
  }
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
