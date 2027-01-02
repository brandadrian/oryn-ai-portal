import { element } from '../phone/elements';

export interface Direction {
  name: string;
  /** In metres */
  distance: number;
  /** Clockwise from straight ahead, in radians */
  turn: number;
}

const ROUND_TO_M = 10;
const ARROW =
  '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M12 2l8 18-8-4-8 4z"/></svg>';

const roundedDistance = (metres: number): string =>
  metres < 1000
    ? `${String(Math.max(ROUND_TO_M, Math.round(metres / ROUND_TO_M) * ROUND_TO_M))} m`
    : `${(metres / 1000).toFixed(1)} km`;

/** One sentence of the running mission at the top of the picture, with the way to go or with the score. */
export class MissionSign {
  readonly #root = element('div', { id: 'mission', hidden: true });
  readonly #text = element('span', { className: 'text' });
  readonly #way = element('span', { className: 'way' });
  readonly #arrow = element('span', { className: 'arrow', innerHTML: ARROW });
  readonly #distance = element('span', {});
  #shown = '';

  constructor() {
    this.#way.append(this.#arrow, this.#distance);
    this.#root.append(this.#text, this.#way);
    this.#root.setAttribute('role', 'status');
    document.body.append(this.#root);
  }

  hide(): void {
    this.#root.hidden = true;
  }

  show(text: string, way: Direction | null = null): void {
    this.#root.hidden = false;
    this.#way.hidden = way === null;
    if (way) this.#arrow.style.transform = `rotate(${way.turn.toFixed(2)}rad)`;
    const distance = way ? `${way.name} ${roundedDistance(way.distance)}` : '';
    if (this.#shown === text + distance) return;
    this.#shown = text + distance;
    this.#text.textContent = text;
    this.#distance.textContent = distance;
  }
}
