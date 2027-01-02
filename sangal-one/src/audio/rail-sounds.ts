/** A loop of filtered noise whose volume and pitch can be set */
export interface NoiseLoop {
  gain: AudioParam;
  frequency: AudioParam;
}

/** What the train sounds need from the mixer; the game hands it in */
export interface RailMixer {
  isPlaying: () => boolean;
  currentTime: () => number;
  /** How loud something at a place is for the listener, 0 to 1, for a range in metres */
  nearness: (x: number, z: number, range: number) => number;
  /** A short sine bell tone */
  bellTone: (frequency: number, start: number, volume: number, release: number) => void;
  noiseLoop: (type: BiquadFilterType, frequency: number, quality: number) => NoiseLoop;
}

/** A train as the sound sees it */
export interface SoundTrain {
  speed: number;
  isRidden: boolean;
  /** The pieces with a place; hidden ones are silent */
  cars: readonly { x: number; z: number; hidden: boolean }[];
}

const BELL_GAP = 0.26;
const BELL_RANGE = 75;
const BELL_VOLUME = 0.05;
const RIDDEN_BELL_VOLUME = 0.022;
const BELL_QUIET = 0.0015;
const ROLL_RANGE = 60;
const UPDATE_GAP_MS = 90;
const FULL_SPEED = 12;
/** Partials of the bell: frequency, share of volume, release in seconds */
const BELL_PARTIALS = [
  [1318, 1, 0.9],
  [2636, 0.5, 0.5],
  [3470, 0.22, 0.3],
] as const;

/** The bell of a train and the rolling and humming of trains near the listener */
export class RailSounds {
  readonly #mixer: RailMixer;
  #roll: NoiseLoop | null = null;
  #hum: NoiseLoop | null = null;
  #next = 0;

  constructor(mixer: RailMixer) {
    this.#mixer = mixer;
  }

  /** Rings a bell `count` times for a train at a place */
  ring(place: { x: number; z: number }, isRidden: boolean, count: number): void {
    const mixer = this.#mixer;
    if (!mixer.isPlaying()) return;
    const volume = isRidden ? RIDDEN_BELL_VOLUME : BELL_VOLUME * mixer.nearness(place.x, place.z, BELL_RANGE);
    if (volume < BELL_QUIET) return;
    const start = mixer.currentTime();
    for (let i = 0; i < count; i++)
      for (const [frequency, share, release] of BELL_PARTIALS)
        mixer.bellTone(frequency, start + i * BELL_GAP, volume * share, release);
  }

  /** Sets the rolling and humming to the loudest train; `time` is in milliseconds */
  update(trains: readonly SoundTrain[], time: number): void {
    const mixer = this.#mixer;
    if (time < this.#next || !mixer.isPlaying()) return;
    this.#next = time + UPDATE_GAP_MS;
    this.#roll ??= mixer.noiseLoop('lowpass', 260, 0.6);
    this.#hum ??= mixer.noiseLoop('bandpass', 620, 3);
    let best = 0;
    let speed = 0;
    for (const train of trains) {
      for (const car of train.cars) {
        const loudness = car.hidden ? 0 : mixer.nearness(car.x, car.z, ROLL_RANGE);
        if (loudness > best) {
          best = loudness;
          speed = train.speed;
        }
      }
      if (train.isRidden) {
        best = 0.5;
        speed = train.speed;
      }
    }
    const now = mixer.currentTime();
    const share = Math.min(1, speed / FULL_SPEED);
    this.#roll.gain.setTargetAtTime(best * share * 0.16, now, 0.15);
    this.#hum.gain.setTargetAtTime(best * share * 0.035, now, 0.15);
    this.#hum.frequency.setTargetAtTime(330 + speed * 42, now, 0.2);
  }
}
