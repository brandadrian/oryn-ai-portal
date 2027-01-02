import { pageElement } from '../page-elements';

export interface LoadingPicture {
  name: string;
  picture: string;
}

export interface Choice {
  label: string;
  press: () => void;
}

/**
 * The loading screen. It already stands in index.html, so that it is visible before the game is loaded.
 * There it also has its style.
 */
export class LoadingScreen {
  readonly #panel = pageElement('loading');
  readonly #picture = pageElement('loading-picture');
  readonly #name = pageElement('loading-name');
  readonly #bar = pageElement('loading-bar');
  readonly #saying = pageElement('loading-saying');
  readonly #message = pageElement('loading-message');
  readonly #choices = pageElement('loading-choices');

  get isOpen(): boolean {
    return !this.#panel.hidden;
  }

  /** Opens the screen with an empty bar. Without a picture only the bar and the saying are shown. */
  show(saying: string, place?: LoadingPicture): void {
    this.#panel.hidden = false;
    this.#name.textContent = place?.name ?? '';
    this.#picture.style.backgroundImage = place ? `url("${place.picture}")` : '';
    this.#saying.textContent = saying;
    this.#message.textContent = '';
    this.#choices.replaceChildren();
    this.progress(0);
  }

  progress(share: number): void {
    const percent = Math.round(share * 100);
    this.#bar.style.width = `${percent}%`;
    this.#bar.parentElement?.setAttribute('aria-valuenow', String(percent));
  }

  /** Buttons below the bar, with an explanation above them if there is one. */
  offer(choices: readonly Choice[], message = ''): void {
    this.#message.textContent = message;
    this.#choices.replaceChildren(
      ...choices.map(({ label, press }) => {
        const button = document.createElement('button');
        button.textContent = label;
        button.addEventListener('click', press);
        return button;
      }),
    );
  }

  hide(): void {
    this.#panel.hidden = true;
  }
}
