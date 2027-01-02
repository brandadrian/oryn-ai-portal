const TURN_FLASH_MS = 900;
const SERVICE_COLOUR = '#dc232b';

/** The small box that shows line, goal and next stop of a bus, for passengers and next to a bus */
export class BusLineBox {
  readonly #box: HTMLElement;
  readonly #tag: HTMLElement;
  readonly #goal: HTMLElement;
  readonly #next: HTMLElement;
  #shown: string | null = null;

  constructor(parent: HTMLElement, document: Document) {
    this.#box = document.createElement('div');
    this.#box.id = 'busLine';
    this.#box.hidden = true;
    this.#box.innerHTML = '<b></b><span></span><small></small>';
    parent.append(this.#box);
    const [tag, goal, next] = Array.from(this.#box.children) as HTMLElement[];
    if (!tag || !goal || !next) throw new Error('The box has three parts');
    this.#tag = tag;
    this.#goal = goal;
    this.#next = next;
  }

  setHidden(hidden: boolean): void {
    this.#box.hidden = hidden;
  }

  get isHidden(): boolean {
    return this.#box.hidden === true;
  }

  /** Writes the three lines; nothing changes if they are the same as before */
  show(tag: string, goal: string, next: string, colour?: string): void {
    const key = tag + goal + next;
    if (this.#shown === key) return;
    this.#shown = key;
    this.#tag.textContent = tag;
    this.#tag.style.background = colour ?? SERVICE_COLOUR;
    this.#tag.hidden = !tag;
    this.#goal.textContent = goal;
    this.#next.textContent = next;
  }

  /** The box flashes when the bus turns round */
  flashTurn(): void {
    this.#box.classList.add('turn');
    setTimeout(() => {
      this.#box.classList.remove('turn');
    }, TURN_FLASH_MS);
  }
}
