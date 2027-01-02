import type { Station } from '../content/schemas/radio';
import { gainOf } from '../domain/audio/loudness';
import { Programme } from '../domain/audio/programme';
import type { Mixer } from './mixer';
import type { Studio } from './studio';

const PLAN_AHEAD_SECONDS = 0.3;

/** The music that is playing at the moment and the nodes it goes through. */
interface Broadcast {
  programme: Programme;
  dry: GainNode;
  echo: GainNode;
}

/** Car radio. The music of the stations is made while it plays. */
export class Radio {
  readonly stations: readonly Station[];
  #mixer: Mixer;
  #number: number;
  #broadcast: Broadcast | null = null;

  /** `stationNumber` counts from 1, 0 is off. */
  constructor(mixer: Mixer, stations: readonly Station[], stationNumber: number) {
    this.#mixer = mixer;
    this.stations = stations;
    this.#number = stationNumber;
  }

  get stationNumber(): number {
    return this.#number;
  }

  get station(): Station | null {
    return this.stations[this.#number - 1] ?? null;
  }

  get isPlaying(): boolean {
    return this.#broadcast !== null;
  }

  tuneTo(stationNumber: number): void {
    this.#number = stationNumber;
    const { studio } = this.#mixer;
    if (studio && this.#broadcast) studio.glide(this.#broadcast.dry.gain, 0, 0.03);
    this.#endBroadcast(300);
  }

  /** Several times per second while the sound is running. `isAudible`: the player sits in a car. */
  update(isAudible: boolean): void {
    const { studio, volumes } = this.#mixer;
    if (!studio) return;
    const station = isAudible ? this.station : null;
    const volume = station ? 0.5 * gainOf(volumes.radio) : 0;
    studio.glide(studio.radioBus.gain, volume, station ? 0.15 : 0.08);
    if (!station) {
      this.#endBroadcast(400);
      return;
    }
    this.#broadcast ??= this.#startBroadcast(studio, station);
    this.#broadcast.programme.playAhead(studio.now, PLAN_AHEAD_SECONDS);
  }

  #startBroadcast(studio: Studio, station: Station): Broadcast {
    const { context, radioBus, random, now } = studio;
    const volume = station.volume ?? 1;
    // A small loudspeaker: the lowest and the highest tones are missing
    const highpass = new BiquadFilterNode(context, { type: 'highpass', frequency: 55 });
    const lowpass = new BiquadFilterNode(context, { type: 'lowpass', frequency: 7800 });
    highpass.connect(lowpass).connect(radioBus);
    const dry = studio.createGain(volume, highpass);
    const echo = studio.createGain(0.55 * volume);
    echo.connect(new ConvolverNode(context, { buffer: studio.echoTail })).connect(radioBus);
    const band = { dry: studio.createInstrument(dry), echo: studio.createInstrument(echo) };
    const programme = new Programme(station, band, now + 0.12, random);
    playTuningNoise(studio);
    return { programme, dry, echo };
  }

  /** Lets the last notes fade before the nodes are taken apart. */
  #endBroadcast(fadeMs: number): void {
    const ended = this.#broadcast;
    if (!ended) return;
    this.#broadcast = null;
    setTimeout(() => {
      ended.dry.disconnect();
      ended.echo.disconnect();
    }, fadeMs);
  }
}

function playTuningNoise(studio: Studio): void {
  const noise = { hertz: 2600, resonance: 0.7, seconds: 0.16, volume: 0.12 };
  studio.createInstrument(studio.radioBus).burst({ filter: 'bandpass', at: studio.now, ...noise });
}
