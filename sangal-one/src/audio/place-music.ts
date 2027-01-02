import type { Station } from '../content/schemas/radio';
import type { SoundsContent } from '../content/schemas/sounds';
import { nearness } from '../domain/audio/loudness';
import { Programme } from '../domain/audio/programme';
import { distanceBetween, type Point } from '../shared/geometry';
import type { Studio } from './studio';

type Source = SoundsContent['music'][number];

const KINDS = {
  // Muffled from far, clear only right at the door
  door: { range: 35, volume: 0.12, cutoff: (level: number) => 220 + 5000 * level ** 4 },
  // A concert: heard quietly from far away, muffled, and clear near the entrance
  hall: { range: 70, volume: 0.15, cutoff: (level: number) => 200 + 5000 * level ** 4 },
  loudspeaker: { range: 60, volume: 0.09, cutoff: (level: number) => 900 + 3000 * level },
} as const;
const PLAN_AHEAD_SECONDS = 0.3;
const WIDEST_PAN = 0.6;

interface Playing {
  programme: Programme;
  input: GainNode;
  filter: BiquadFilterNode;
  pan: StereoPannerNode;
}

/** Music from a place: behind a door or out of a loudspeaker. Made while it plays, like the radio. */
export class PlaceMusic {
  readonly #sources: readonly Source[];
  readonly #stations: readonly Station[];
  readonly #heading: () => number;
  #playing = new Map<string, Playing>();

  constructor(sources: readonly Source[], stations: readonly Station[], heading: () => number) {
    this.#sources = sources;
    this.#stations = stations;
    this.#heading = heading;
  }

  /** `listener` is null while nothing is to be heard. */
  update(studio: Studio, listener: Point | null): void {
    for (const source of this.#sources) this.#updateOne(studio, source, listener);
  }

  #updateOne(studio: Studio, { name, place, station, from }: Source, listener: Point | null): void {
    const [x, z] = place;
    const { range, volume, cutoff } = KINDS[from];
    const level = listener ? nearness(distanceBetween({ x, z }, listener), range) : 0;
    const music = typeof station === 'number' ? this.#stations[station - 1] : station;
    let playing = this.#playing.get(name);
    if (level <= 0 || !listener || !music) {
      if (playing) this.#end(studio, name, playing);
      return;
    }
    playing ??= this.#start(studio, name, music);
    const heading = this.#heading();
    const side =
      ((x - listener.x) * Math.cos(heading) + (z - listener.z) * Math.sin(heading)) /
      (distanceBetween({ x, z }, listener) + 2);
    studio.glide(playing.pan.pan, Math.max(-WIDEST_PAN, Math.min(WIDEST_PAN, side)), 0.1);
    studio.glide(playing.input.gain, volume * level, 0.2);
    studio.glide(playing.filter.frequency, cutoff(level), 0.2);
    playing.programme.playAhead(studio.now, PLAN_AHEAD_SECONDS);
  }

  #start(studio: Studio, name: string, station: Station): Playing {
    const pan = new StereoPannerNode(studio.context);
    pan.connect(studio.effectsBus);
    const filter = new BiquadFilterNode(studio.context, { type: 'lowpass', frequency: 220 });
    filter.connect(pan);
    const input = studio.createGain(0, filter);
    const instrument = studio.createInstrument(input);
    const band = { dry: instrument, echo: instrument };
    const programme = new Programme(station, band, studio.now + 0.12, studio.random);
    const playing = { programme, input, filter, pan };
    this.#playing.set(name, playing);
    return playing;
  }

  #end(studio: Studio, name: string, { input, filter, pan }: Playing): void {
    this.#playing.delete(name);
    studio.glide(input.gain, 0, 0.1);
    setTimeout(() => {
      input.disconnect();
      filter.disconnect();
      pan.disconnect();
    }, 600);
  }
}
