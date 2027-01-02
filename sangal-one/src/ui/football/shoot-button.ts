import { element } from '../phone/elements';

export interface ShootLabels {
  text: string;
  /** What stands on the space bar */
  key: string;
}

const KEY_CODE = 'Space';

/** The one large button of the training. While playing the space bar belongs to it alone. */
export class ShootButton {
  readonly #button = element('button', { id: 'shoot', type: 'button', hidden: true, tabIndex: -1 });
  readonly #onShoot: () => void;
  #isPlaying = false;

  constructor({ text, key }: ShootLabels, onShoot: () => void) {
    this.#onShoot = onShoot;
    this.#button.append(element('kbd', { textContent: key }), text);
    this.#button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      event.stopPropagation();
      onShoot();
    });
    document.body.append(this.#button);
    window.addEventListener(
      'keydown',
      (event) => {
        this.#shootByKey(event);
      },
      true,
    );
  }

  /** While playing, the other buttons of a phone make room. */
  setPlaying(isPlaying: boolean): void {
    this.#isPlaying = isPlaying;
    document.documentElement.classList.toggle('training', isPlaying);
    if (!isPlaying) this.#button.hidden = true;
  }

  setReady(isReady: boolean): void {
    const isHidden = !isReady || !this.#isPlaying;
    if (this.#button.hidden !== isHidden) this.#button.hidden = isHidden;
  }

  #shootByKey(event: KeyboardEvent): void {
    if (!this.#isPlaying || event.code !== KEY_CODE) return;
    event.stopImmediatePropagation();
    event.preventDefault();
    if (!event.repeat && !this.#button.hidden) this.#onShoot();
  }
}
