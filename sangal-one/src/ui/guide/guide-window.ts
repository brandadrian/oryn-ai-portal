import { showKeyLabel } from '../key-label';
import type { HotspotsContent } from '../../content/schemas/hotspots';
import type { MenusContent } from '../../content/schemas/menus';
import type { Spot } from '../../domain/search/place-search';
import { MenuWindow, type MenuHost } from '../menu/menu-window';
import { element } from '../phone/elements';

const SHORTCUT = 'L';

export interface GuideHost extends MenuHost {
  goTo: (spot: Spot) => void;
  hasKeyboard: boolean;
}

/** Window with all known places. A click on one of them jumps there. */
export class GuideWindow {
  readonly window: MenuWindow;
  readonly #host: GuideHost;
  readonly #note: HTMLParagraphElement;
  readonly #lists: HTMLElement[];

  constructor(labels: MenusContent, { heading, groups }: HotspotsContent, host: GuideHost) {
    this.#host = host;
    this.window = new MenuWindow('guide', host);
    const { dialog, trigger } = this.window;
    const { title, note } = labels.guide;
    const close = this.window.closeButton(labels.close, SHORTCUT);
    close.id = 'exitGuide';
    this.#note = element('p', { textContent: note });
    this.#lists = groups.flatMap(({ name, places }) => {
      const list = element('nav', {});
      list.append(...places.map((place) => this.createSpotButton(place)));
      return [element('h3', { textContent: name }), list];
    });
    dialog.append(
      close,
      element('small', { textContent: heading }),
      element('h2', { textContent: title }),
      this.#note,
      ...this.#lists,
    );
    showKeyLabel(trigger, title, host.hasKeyboard ? SHORTCUT : '');
    document.body.append(dialog, trigger);
  }

  /** Puts the search above the list. */
  addSearch(...elements: HTMLElement[]): void {
    this.#note.after(...elements);
  }

  showLists(isShown: boolean): void {
    for (const part of this.#lists) part.hidden = !isShown;
  }

  createSpotButton(spot: Spot, hint = spot.hint): HTMLButtonElement {
    const button = element('button', { textContent: spot.name });
    button.append(element('small', { textContent: hint }));
    button.addEventListener('click', () => {
      this.window.dialog.close();
      this.#host.goTo(spot);
    });
    return button;
  }
}
