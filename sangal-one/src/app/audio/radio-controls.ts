import type { Radio } from '../../audio/radio';
import type { RadioContent } from '../../content/schemas/radio';
import { nextStation } from '../../domain/audio/stations';
import type { SoundMemory } from './sound-memory';

export interface RadioWorld {
  announce: (text: string) => void;
  /** True while the player drives and no menu is open. */
  canTune: () => boolean;
}

/** Key and stored station of the car radio. */
export class RadioControls {
  #radio: Radio;
  #memory: SoundMemory;
  #texts: RadioContent['texts'];
  #world: RadioWorld;

  constructor(radio: Radio, memory: SoundMemory, content: RadioContent, world: RadioWorld) {
    this.#radio = radio;
    this.#memory = memory;
    this.#texts = content.texts;
    this.#world = world;
    addEventListener('keydown', ({ code, repeat }) => {
      if (code === content.key && !repeat && world.canTune()) {
        this.tuneTo(nextStation(radio.stationNumber, radio.stations.length));
      }
    });
  }

  tuneTo(stationNumber: number): void {
    this.#radio.tuneTo(stationNumber);
    this.#memory.keepStation(stationNumber);
    const { station } = this.#radio;
    this.#world.announce(
      station ? [this.#texts.on, station.name, station.mood].join('  ·  ') : this.#texts.off,
    );
  }
}
