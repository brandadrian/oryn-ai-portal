import { playBurst, playTone } from './play-notes';
import type { NoiseLoop, Studio } from './studio';

/** What is heard of the funicular now */
export interface FunicularMotion {
  /** 0 standing to 1 full speed */
  speed: number;
  /** 0 out of earshot to 1 inside the car */
  level: number;
}

const ROLL_VOLUME = 0.2;
const HUM_VOLUME = 0.035;
const HUM_HERTZ = 88;
const SIGNAL_HERTZ = [880, 698] as const;
/** Length of a rail at full speed in seconds */
const JOINT_SECONDS = 0.7;

interface Running {
  roll: NoiseLoop;
  hum: { tone: OscillatorNode; gain: GainNode };
}

/** Rolling wheels, the humming drive and the signal of the doors. Generated until there are recordings (FR-109). */
export class FunicularSound {
  #running: Running | null = null;
  #nextJoint = 0;

  /** Several times per second, null when nothing is to be heard */
  update(studio: Studio, motion: FunicularMotion | null): void {
    if (!motion || motion.level <= 0) {
      this.#end(studio);
      return;
    }
    const { speed, level } = motion;
    const { roll, hum } = (this.#running ??= this.#start(studio));
    studio.glide(roll.gain.gain, ROLL_VOLUME * level * speed, 0.2);
    studio.glide(roll.filter.frequency, 160 + 320 * speed, 0.2);
    studio.glide(hum.gain.gain, HUM_VOLUME * level * Math.min(1, speed * 3), 0.2);
    studio.glide(hum.tone.frequency, HUM_HERTZ * (0.6 + 0.4 * speed), 0.2);
    if (speed > 0.2 && studio.now >= this.#nextJoint) {
      this.#nextJoint = studio.now + JOINT_SECONDS / speed;
      const thump = { filter: 'lowpass', hertz: 210, seconds: 0.09, volume: 0.1 * level * speed } as const;
      for (const late of [0, 0.13])
        playBurst(studio.noise, studio.effectsBus, { ...thump, at: studio.now + late }, studio.random);
    }
  }

  /** Two notes before the doors close and after they have opened */
  signal(studio: Studio, level: number): void {
    for (const [index, hertz] of SIGNAL_HERTZ.entries())
      playTone(studio.context, studio.effectsBus, {
        wave: 'sine',
        hertz,
        at: studio.now + 0.02 + index * 0.22,
        seconds: 0.35,
        volume: 0.09 * level,
      });
  }

  #start(studio: Studio): Running {
    const roll = studio.createNoiseLoop('lowpass', 200, 0.8);
    const gain = studio.createGain(0, studio.effectsBus);
    const tone = new OscillatorNode(studio.context, { type: 'triangle', frequency: HUM_HERTZ });
    tone.connect(gain);
    tone.start();
    return { roll, hum: { tone, gain } };
  }

  #end(studio: Studio): void {
    if (!this.#running) return;
    const { roll, hum } = this.#running;
    this.#running = null;
    const end = studio.now + 0.8;
    for (const { gain } of [roll.gain, hum.gain]) studio.glide(gain, 0, 0.12);
    roll.source.stop(end);
    hum.tone.stop(end);
    hum.tone.onended = () => {
      roll.gain.disconnect();
      hum.gain.disconnect();
    };
  }
}
