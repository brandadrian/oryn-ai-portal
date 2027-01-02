import { element } from '../phone/elements';

export interface MenuHost {
  /** True while another window is open or the game has not begun. */
  isBlocked: () => boolean;
  /** Puts the large map away and lets go of all keys before the window opens. */
  coverGame: () => void;
  releaseKeys: () => void;
}

/** A window above the game with the button that opens it. The game stands still meanwhile. */
export class MenuWindow {
  readonly dialog: HTMLDialogElement;
  readonly trigger: HTMLButtonElement;
  /** Called after the window was opened. */
  onOpen: () => void = () => undefined;
  /** The button lets go of the focus when it is pressed, so that the keys steer the game again afterwards. */
  releasesFocus = false;
  readonly #host: MenuHost;

  constructor(id: string, host: MenuHost) {
    this.dialog = element('dialog', { id });
    this.trigger = element('button', { id: `${id}Trigger` });
    this.#host = host;
    this.trigger.addEventListener('click', () => {
      if (this.releasesFocus) this.trigger.blur();
      this.toggle();
    });
    this.dialog.addEventListener('close', host.releaseKeys);
  }

  toggle(): void {
    if (this.dialog.open) {
      this.dialog.close();
      return;
    }
    if (this.#host.isBlocked()) return;
    this.#host.coverGame();
    this.dialog.showModal();
    this.onOpen();
  }

  closeButton(label: string, shortcut: string): HTMLButtonElement {
    const result = element('button', { textContent: shortcut ? `${label}\u3000${shortcut}` : label });
    result.addEventListener('click', () => {
      this.dialog.close();
    });
    return result;
  }

  /** The space around the window closes it, too. */
  closeOnBackdrop(): void {
    this.dialog.addEventListener('click', (event) => {
      if (event.target === this.dialog) this.dialog.close();
    });
  }
}
