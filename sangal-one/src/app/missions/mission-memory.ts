import type { MissionProgress } from '../../domain/missions/mission-log';

const STORAGE_KEY = 'sangal.missions';

function isProgress(value: unknown): value is MissionProgress {
  if (typeof value !== 'object' || value === null || !('done' in value) || !('running' in value))
    return false;
  const { done, running } = value;
  const areNames = Array.isArray(done) && done.every((id) => typeof id === 'string');
  return areNames && (running === null || typeof running === 'string');
}

/** Keeps the progress of the missions for the next visit. */
export class MissionMemory {
  readonly #storage: Pick<Storage, 'getItem' | 'setItem'>;

  constructor(storage: Pick<Storage, 'getItem' | 'setItem'>) {
    this.#storage = storage;
  }

  read(): MissionProgress {
    try {
      const stored: unknown = JSON.parse(this.#storage.getItem(STORAGE_KEY) ?? 'null');
      if (isProgress(stored)) return stored;
    } catch {
      // Unreadable or no storage: every mission is open
    }
    return { done: [], running: null };
  }

  keep(progress: MissionProgress): void {
    try {
      this.#storage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Private browsing without storage: the progress lasts as long as the page
    }
  }
}
