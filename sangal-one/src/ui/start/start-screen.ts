import type { CreditsContent } from '../../content/schemas/credits';
import type { MenusContent } from '../../content/schemas/menus';
import type { Spot } from '../../domain/search/place-search';
import { paragraphNodes } from '../menu/paragraph';
import { element } from '../phone/elements';

export interface StartScreenContent {
  labels: MenusContent['start'];
  lead: string;
  /** `text` says what there is at the place, beside the short `hint` of the hotspot */
  places: readonly (Spot & { text: string })[];
  characters: readonly { id: string; name: string; text: string }[];
  credits: CreditsContent['short'];
}

export interface StartScreenHost {
  character: () => string;
  chooseCharacter: (id: string) => void;
  /** Brings the player to the place and calls `onArrival` there. */
  travelTo: (place: Spot, onArrival: () => void) => void;
  lookAt: (place: Spot) => void;
  /** Stops driving and puts the large map away before the screen covers the game. */
  interruptGame: () => void;
  onToggle: (isOpen: boolean) => void;
}

function createCard(title: string, text: string, onPress: () => void): HTMLButtonElement {
  const card = element('button', {});
  card.append(element('b', { textContent: title }), element('span', { textContent: text }));
  card.addEventListener('click', onPress);
  return card;
}

/** Choice of player and place. Behind it the player already stands at the chosen place. */
export class StartScreen {
  readonly #content: StartScreenContent;
  readonly #host: StartScreenHost;
  readonly #panel = element('main', { id: 'start', hidden: true });
  readonly #begin: HTMLButtonElement;
  readonly #characterCards: HTMLButtonElement[];
  readonly #placeCards: HTMLButtonElement[];
  /** The text of the chosen place, for screens whose cards have room for the name only */
  readonly #about = element('p', { className: 'about' });
  #place = 0;
  /** Only the last one of several journeys counts */
  #journey = 0;

  constructor(content: StartScreenContent, host: StartScreenHost) {
    this.#content = content;
    this.#host = host;
    this.#characterCards = content.characters.map((character) => this.#createCharacterCard(character));
    this.#placeCards = content.places.map(({ name, hint, text }, index) => {
      const card = createCard(name, hint, () => {
        this.#travelTo(index);
      });
      card.append(element('span', { className: 'story', textContent: text }));
      card.dataset.place = String(index);
      return card;
    });
    this.#begin = element('button', { id: 'go', textContent: content.labels.begin });
    this.#begin.addEventListener('click', () => {
      this.begin();
    });
    this.#fillPanel();
    document.body.append(this.#panel);
    window.addEventListener('keydown', (event) => {
      const isEnter = event.code === 'Enter' || event.code === 'NumpadEnter';
      if (isEnter && !(event.target instanceof HTMLButtonElement)) this.begin();
    });
  }

  get isOpen(): boolean {
    return !this.#panel.hidden;
  }

  show(): void {
    if (this.isOpen) return;
    this.#host.interruptGame();
    this.#toggle(true);
    this.#travelTo(0);
    this.#begin.focus({ preventScroll: true });
  }

  begin(): void {
    if (!this.isOpen || this.#begin.disabled) return;
    this.#toggle(false);
    this.#begin.blur();
  }

  #toggle(isOpen: boolean): void {
    this.#panel.hidden = !isOpen;
    document.documentElement.classList.toggle('starting', isOpen);
    this.#host.onToggle(isOpen);
  }

  #createCharacterCard({ id, name, text }: StartScreenContent['characters'][number]): HTMLButtonElement {
    const card = createCard(name, text, () => {
      this.#host.chooseCharacter(id);
      this.#markChosen();
    });
    card.dataset.figure = id;
    return card;
  }

  #fillPanel(): void {
    const { labels, lead, credits } = this.#content;
    const title = element('h1', {});
    title.append(element('img', { src: 'assets/logo/logo.svg', alt: 'SANGAL ONE' }));
    const characters = element('div', { className: 'figures' });
    characters.append(...this.#characterCards);
    const places = element('div', { className: 'spots' });
    places.append(...this.#placeCards);
    const footer = element('footer', {});
    footer.append(...paragraphNodes(credits));
    // Stays in sight while the screen scrolls
    const bar = element('div', { className: 'bar' });
    bar.append(this.#about, this.#begin);
    this.#panel.append(
      title,
      element('p', { className: 'lead', textContent: lead }),
      element('h2', { textContent: labels.whoTitle }),
      characters,
      element('h2', { textContent: labels.whereTitle }),
      places,
      bar,
      footer,
    );
  }

  #markChosen(): void {
    for (const card of this.#characterCards)
      card.setAttribute('aria-pressed', String(card.dataset.figure === this.#host.character()));
    for (const [index, card] of this.#placeCards.entries())
      card.setAttribute('aria-pressed', String(index === this.#place));
    this.#about.textContent = this.#content.places[this.#place]?.text ?? '';
  }

  #travelTo(index: number): void {
    const place = this.#content.places[index];
    if (!place) return;
    this.#place = index;
    this.#markChosen();
    const journey = ++this.#journey;
    this.#begin.disabled = true;
    this.#host.travelTo(place, () => {
      if (journey !== this.#journey) return;
      this.#host.lookAt(place);
      this.#begin.disabled = false;
    });
  }
}
