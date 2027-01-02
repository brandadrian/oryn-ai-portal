import { showKeyLabel } from '../key-label';

/** Text button at the edge of the screen that shows whether the sound is on. */
export class SoundButton {
  #button = document.createElement('button');
  #texts: { on: string; off: string };
  #keyLabel: string;

  /** `keyLabel` is the key that does the same, empty without a keyboard. */
  constructor(texts: { on: string; off: string }, keyLabel: string, onPress: () => void) {
    this.#texts = texts;
    this.#keyLabel = keyLabel;
    this.#button.id = 'soundTrigger';
    this.#button.onclick = () => {
      onPress();
      this.#button.blur();
    };
    document.body.append(this.#button);
  }

  show(isOn: boolean): void {
    showKeyLabel(this.#button, isOn ? this.#texts.on : this.#texts.off, this.#keyLabel);
  }
}
