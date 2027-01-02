import type { Station } from '../content/schemas/radio';
import type { SoundsContent } from '../content/schemas/sounds';
import { nearness } from '../domain/audio/loudness';
import { Programme } from '../domain/audio/programme';
import { distanceBetween, type Point } from '../shared/geometry';
import type { Studio } from './studio';

const RANGE = 35;
const VOLUME = 0.12;
const PLAN_AHEAD_SECONDS = 0.3;

interface Playing {
  programme: Programme;
  input: GainNode;
  filter: BiquadFilterNode;
}

/** Music from inside a house: muffled from far, clear at the door. Made while it plays, like the radio. */
export class DoorMusic {
  readonly #doors: SoundsContent['doors'];
  readonly #stations: readonly Station[];
  #playing = new Map<string, Playing>();

  constructor(doors: SoundsContent['doors'], stations: readonly Station[]) {
    this.#doors = doors;
    this.#stations = stations;
  }

  /** `listener` is null while nothing is to be heard. */
  update(studio: Studio, listener: Point | null): void {
    for (const { name, place, station } of this.#doors) {
      const [x, z] = place;
      const level = listener ? nearness(distanceBetween({ x, z }, listener), RANGE) : 0;
      const music = this.#stations[station - 1];
      let playing = this.#playing.get(name);
      if (level <= 0 || !music) {
        if (playing) this.#end(studio, name, playing);
        continue;
      }
      playing ??= this.#start(studio, name, music);
      studio.glide(playing.input.gain, VOLUME * level, 0.2);
      studio.glide(playing.filter.frequency, 220 + 5000 * level ** 4, 0.2);
      playing.programme.playAhead(studio.now, PLAN_AHEAD_SECONDS);
    }
  }

  #start(studio: Studio, name: string, station: Station): Playing {
    const filter = new BiquadFilterNode(studio.context, { type: 'lowpass', frequency: 220 });
    filter.connect(studio.effectsBus);
    const input = studio.createGain(0, filter);
    const instrument = studio.createInstrument(input);
    const band = { dry: instrument, echo: instrument };
    const playing = {
      programme: new Programme(station, band, studio.now + 0.12, studio.random),
      input,
      filter,
    };
    this.#playing.set(name, playing);
    return playing;
  }

  #end(studio: Studio, name: string, { input, filter }: Playing): void {
    this.#playing.delete(name);
    studio.glide(input.gain, 0, 0.1);
    setTimeout(() => {
      input.disconnect();
      filter.disconnect();
    }, 600);
  }
}
