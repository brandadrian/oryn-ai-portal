import type { Volumes } from '../../domain/audio/loudness';
import { readStation } from '../../domain/audio/stations';

type Store = Pick<Storage, 'getItem' | 'setItem'>;

const KEYS = { sound: 'sangal.ton', volumes: 'sangal.laut', station: 'sangal.radio' };
const OFF = 'aus';
const ON = 'an';

/** Keeps the sound settings of the player between two visits. */
export class SoundMemory {
  #store: Store;

  constructor(store: Store) {
    this.#store = store;
  }

  get isOn(): boolean {
    return this.#store.getItem(KEYS.sound) !== OFF;
  }

  set isOn(isOn: boolean) {
    this.#store.setItem(KEYS.sound, isOn ? ON : OFF);
  }

  /** The stored volumes, those without an entry keep their value from `usual`. */
  volumes(usual: Volumes): Volumes {
    try {
      return { ...usual, ...(JSON.parse(this.#store.getItem(KEYS.volumes) ?? '{}') as Partial<Volumes>) };
    } catch {
      return { ...usual };
    }
  }

  keepVolumes(volumes: Volumes): void {
    this.#store.setItem(KEYS.volumes, JSON.stringify(volumes));
  }

  station(stationCount: number): number {
    return readStation(this.#store.getItem(KEYS.station), stationCount);
  }

  keepStation(station: number): void {
    this.#store.setItem(KEYS.station, String(station));
  }
}
