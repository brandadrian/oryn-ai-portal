import type { PicturePoint } from '../../domain/football/shooting-view';
import { button, element } from '../phone/elements';

export interface ShootingScreenHost {
  aim: (point: PicturePoint) => void;
  /** Without a point the shot goes where the target already is. */
  shoot: (point?: PicturePoint) => void;
  stop: () => void;
}

const DIRECTIONS: Partial<Record<string, PicturePoint>> = {
  ArrowLeft: { right: -1, up: 0 },
  ArrowRight: { right: 1, up: 0 },
  ArrowUp: { right: 0, up: 1 },
  ArrowDown: { right: 0, up: -1 },
};
const FLASH_MS = 1400;

const pointOf = ({ clientX, clientY }: PointerEvent): PicturePoint => ({
  right: (clientX / window.innerWidth) * 2 - 1,
  up: 1 - (clientY / window.innerHeight) * 2,
});

/** Keys of the browser itself, such as reloading, are left alone. */
const belongsToBrowser = ({ code, ctrlKey, metaKey, altKey }: KeyboardEvent): boolean =>
  ctrlKey || metaKey || altKey || /^F\d+$/.test(code);

/** Covers the whole picture while somebody shoots: pointing aims, a click or a tap shoots. Nothing else can be used. */
export class ShootingScreen {
  readonly #root = element('div', { id: 'shooting', hidden: true });
  readonly #result = element('strong', { className: 'result' });
  readonly #host: ShootingScreenHost;
  readonly #held = new Set<string>();
  #flashEnd = 0;

  constructor(labels: { stop: string; help: string }, host: ShootingScreenHost) {
    this.#host = host;
    this.#result.setAttribute('role', 'status');
    const help = element('p', { textContent: labels.help });
    this.#root.append(this.#result, help, button(labels.stop, host.stop));
    this.#root.addEventListener('pointermove', (event) => {
      host.aim(pointOf(event));
    });
    this.#root.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      host.shoot(pointOf(event));
    });
    document.body.append(this.#root);
    this.#listenToKeys();
  }

  get isOpen(): boolean {
    return !this.#root.hidden;
  }

  /** Width of the picture by its height */
  get aspect(): number {
    return window.innerWidth / window.innerHeight;
  }

  /** Where the arrow keys push the target, -1 to 1. */
  get push(): PicturePoint {
    const push = { right: 0, up: 0 };
    for (const code of this.#held) {
      push.right += DIRECTIONS[code]?.right ?? 0;
      push.up += DIRECTIONS[code]?.up ?? 0;
    }
    return push;
  }

  setOpen(isOpen: boolean): void {
    this.#root.hidden = !isOpen;
    this.#held.clear();
    this.#result.classList.remove('on');
    document.documentElement.classList.toggle('training', isOpen);
  }

  /** Shows large for a moment how the shot ended. */
  flash(text: string): void {
    this.#result.textContent = text;
    this.#result.classList.add('on');
    window.clearTimeout(this.#flashEnd);
    this.#flashEnd = window.setTimeout(() => {
      this.#result.classList.remove('on');
    }, FLASH_MS);
  }

  #listenToKeys(): void {
    window.addEventListener(
      'keydown',
      (event) => {
        if (!this.isOpen || belongsToBrowser(event)) return;
        event.stopImmediatePropagation();
        event.preventDefault();
        this.#press(event);
      },
      true,
    );
    window.addEventListener('keyup', ({ code }) => this.#held.delete(code), true);
    window.addEventListener('blur', () => {
      this.#held.clear();
    });
  }

  #press({ code, repeat }: KeyboardEvent): void {
    if (DIRECTIONS[code]) this.#held.add(code);
    else if (repeat) return;
    else if (code === 'Space') this.#host.shoot();
    else if (code === 'Escape') this.#host.stop();
  }
}
