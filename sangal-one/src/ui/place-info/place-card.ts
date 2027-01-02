import type { PlaceNotes } from '../../domain/map/place-notes';
import type { Point } from '../../shared/geometry';
import { element } from '../phone/elements';

const CHECK_INTERVAL_MS = 600;

export interface PlaceCardHost {
  player: () => Point;
  /** True while a window or the map covers the game and while somebody drives fast. */
  isBusy: () => boolean;
}

/** Small card with a text about the well-known place where the player arrives. A click puts it away. */
export class PlaceCard {
  readonly #card = element('article', { id: 'placeCard', hidden: true });
  readonly #host: PlaceCardHost;
  #notes: PlaceNotes | null = null;

  constructor(host: PlaceCardHost) {
    this.#host = host;
    this.#card.setAttribute('role', 'status');
    this.#card.addEventListener('click', () => {
      this.#card.hidden = true;
    });
    document.body.append(this.#card);
    window.setInterval(() => {
      if (this.#notes) this.#update(this.#notes);
    }, CHECK_INTERVAL_MS);
  }

  useNotes(notes: PlaceNotes): void {
    this.#notes = notes;
  }

  #update(notes: PlaceNotes): void {
    const now = performance.now() / 1000;
    const player = this.#host.player();
    if (!this.#card.hidden && notes.isOver(player, now)) this.#card.hidden = true;
    if (this.#host.isBusy()) return;
    const note = notes.next(player, now);
    if (!note) return;
    this.#card.replaceChildren(
      element('b', { textContent: note.name }),
      element('p', { textContent: note.text }),
    );
    this.#card.hidden = false;
  }
}
