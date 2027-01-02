import type { Mixer } from '../../audio/mixer';
import type { SoundsContent } from '../../content/schemas/sounds';
import type { VolumeKind } from '../../domain/audio/loudness';
import { SoundButton } from '../../ui/sound/sound-button';
import type { SoundMemory } from './sound-memory';

const SOUND_KEY = { code: 'KeyN', label: 'N' };
/** Browsers allow sound only after one of these. Which one counts differs from browser to browser. */
const INPUTS = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'];

/** Button, key and stored settings of the sound. */
export class SoundControls {
  #mixer: Mixer;
  #memory: SoundMemory;
  #texts: SoundsContent['texts'];
  #announce: (text: string) => void;
  #button: SoundButton;

  constructor(
    mixer: Mixer,
    memory: SoundMemory,
    texts: SoundsContent['texts'],
    { announce, hasKeyboard }: { announce: (text: string) => void; hasKeyboard: boolean },
  ) {
    this.#mixer = mixer;
    this.#memory = memory;
    this.#texts = texts;
    this.#announce = announce;
    const toggle = () => {
      this.#toggle();
    };
    this.#button = new SoundButton(texts, hasKeyboard ? SOUND_KEY.label : '', toggle);
    this.#button.show(mixer.isOn);
    for (const input of INPUTS) {
      addEventListener(
        input,
        () => {
          mixer.start();
        },
        true,
      );
    }
    addEventListener('keydown', ({ code, repeat }) => {
      if (code === SOUND_KEY.code && !repeat) toggle();
    });
    document.addEventListener('visibilitychange', () => {
      mixer.followVisibility(document.hidden);
    });
  }

  switchOn(isOn: boolean): void {
    this.#memory.isOn = isOn;
    this.#mixer.switchOn(isOn);
    this.#button.show(isOn);
  }

  setVolume(kind: VolumeKind, volume: number): void {
    this.#mixer.setVolume(kind, volume);
    this.#memory.keepVolumes(this.#mixer.volumes);
  }

  #toggle(): void {
    const isOn = !this.#mixer.isOn;
    this.switchOn(isOn);
    this.#announce(isOn ? this.#texts.on : this.#texts.off);
  }
}
