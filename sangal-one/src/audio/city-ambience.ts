import type { SoundsContent } from '../content/schemas/sounds';
import { BELL_RANGE, playBells, playBird } from '../domain/audio/city-sounds';
import { distanceBetween, type Point } from '../shared/geometry';
import type { Studio } from './studio';

/** Soft noise of the city that swells and fades, church bells nearby and birds. */
export class CityAmbience {
  #studio: Studio;
  #bells: SoundsContent['churchBells'];
  #nextBells = 0;
  #nextBird = 0;

  constructor(studio: Studio, bells: SoundsContent['churchBells'], isSmallSpeaker: boolean) {
    this.#studio = studio;
    this.#bells = bells;
    // Hardly audible on purpose, loud noise is tiring
    const city = studio.createNoiseLoop('lowpass', isSmallSpeaker ? 480 : 300, 0.5);
    city.gain.gain.value = 0.02;
    const air = studio.createNoiseLoop('bandpass', 900, 0.4);
    air.gain.gain.value = 0.002;
    const swell = new OscillatorNode(studio.context, { frequency: 0.07 });
    swell.connect(studio.createGain(0.005, city.gain.gain));
    swell.start();
  }

  update(listener: Point, hasRecordedBirds = false): void {
    const { effects, now, random } = this.#studio;
    const distance = distanceBetween(this.#bells, listener);
    if (distance < BELL_RANGE && now > this.#nextBells) {
      this.#nextBells = playBells(effects, this.#bells, distance, now, random);
    }
    if (now > this.#nextBird) {
      this.#nextBird = now + 2 + random() * 9;
      if (!hasRecordedBirds) playBird(effects, now, random);
    }
  }
}
