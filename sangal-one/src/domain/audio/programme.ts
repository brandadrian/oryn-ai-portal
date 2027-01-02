import type { Station } from '../../content/schemas/radio';
import type { Random } from './sound';
import { createStyle } from './styles';
import type { Band, StylePlayer } from './styles/style';

const BARS_PER_TUNE = 16;
/** After a longer interruption the music goes on from now instead of catching up. */
const LONGEST_DELAY = 0.3;

/** The running music of a station: says step by step what is played when. */
export class Programme {
  #station: Station;
  #play: StylePlayer;
  #stepSeconds: number;
  #step = 0;
  #next: number;

  constructor(station: Station, band: Band, startAt: number, random: Random) {
    this.#station = station;
    this.#play = createStyle(station, band, random);
    this.#stepSeconds = 60 / station.bpm / station.stepsPerBeat;
    this.#next = startAt;
  }

  /** Plays all steps that start within the next `ahead` seconds. */
  playAhead(now: number, ahead: number): void {
    if (this.#next < now - LONGEST_DELAY) this.#next = now + 0.05;
    while (this.#next < now + ahead) {
      this.#playStep();
      this.#step++;
      this.#next += this.#stepSeconds;
    }
  }

  #playStep(): void {
    const { stepsPerBar, swing = 0 } = this.#station;
    const bar = Math.floor(this.#step / stepsPerBar);
    const step = this.#step % stepsPerBar;
    if (step === 0 && bar > 0 && bar % BARS_PER_TUNE === 0) this.#play.renew();
    const at = this.#next + (step % 2 ? this.#stepSeconds * swing : 0);
    this.#play.step({ at, step, bar, seconds: this.#stepSeconds });
  }
}
