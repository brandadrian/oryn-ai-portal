import type { MenusContent } from '../../content/schemas/menus';
import { formatDistance, plainText, searchPlaces, type SearchEntry } from '../../domain/search/place-search';
import { distanceBetween, type Point } from '../../shared/geometry';
import type { GuideWindow } from '../guide/guide-window';
import { element } from '../phone/elements';

export interface SearchHost {
  player: () => Point;
  /** Loads the shops, stops and streets of the whole city. */
  loadCity: () => Promise<SearchEntry[]>;
  hasKeyboard: boolean;
}

/** Search field in the window of the known places: first known places, then everything in the city. */
export class SpotSearch {
  readonly #guide: GuideWindow;
  readonly #host: SearchHost;
  readonly #field: HTMLInputElement;
  readonly #found = element('nav', { hidden: true });
  readonly #nothing: HTMLParagraphElement;
  #entries: readonly SearchEntry[];
  #isLoading = false;

  constructor(
    guide: GuideWindow,
    labels: MenusContent['guide'],
    hotspots: readonly SearchEntry[],
    host: SearchHost,
  ) {
    this.#guide = guide;
    this.#host = host;
    this.#entries = hotspots;
    this.#nothing = element('p', { hidden: true, textContent: labels.nothingFound });
    this.#field = this.#createField(labels.search);
    guide.addSearch(this.#field, this.#found, this.#nothing);
    guide.window.dialog.addEventListener('close', () => {
      this.#field.value = '';
      this.#field.blur();
      this.#show();
    });
    guide.window.onOpen = () => {
      this.#load();
      if (host.hasKeyboard) this.#field.focus();
    };
  }

  #createField(label: string): HTMLInputElement {
    const field = element('input', {
      type: 'search',
      id: 'spotSearch',
      placeholder: label,
      autocomplete: 'off',
      spellcheck: false,
      enterKeyHint: 'go',
    });
    field.setAttribute('aria-label', label);
    field.addEventListener('input', () => {
      this.#show();
    });
    field.addEventListener('focus', () => {
      this.#load();
    });
    // Typing does not steer the player. Enter jumps to the first hit
    field.addEventListener('keyup', (event) => {
      event.stopPropagation();
    });
    field.addEventListener('keydown', (event) => {
      event.stopPropagation();
      // The key that opened the window is still held down
      if (event.repeat && field.value === '') event.preventDefault();
      if (event.key === 'Enter') this.#found.querySelector('button')?.click();
    });
    return field;
  }

  /** Once per game. After a failure the next opening tries again. */
  #load(): void {
    if (this.#isLoading) return;
    this.#isLoading = true;
    void this.#host.loadCity().then(
      (entries) => {
        this.#entries = [...this.#entries, ...entries];
        this.#show();
      },
      () => {
        this.#isLoading = false;
      },
    );
  }

  #show(): void {
    const text = this.#field.value;
    const player = this.#host.player();
    const hits = searchPlaces(this.#entries, text, player);
    const isSearching = plainText(text) !== '';
    this.#guide.showLists(!isSearching);
    this.#found.hidden = !isSearching;
    this.#nothing.hidden = !isSearching || hits.length > 0;
    this.#found.replaceChildren(...hits.map((entry) => this.#createHit(entry, player)));
  }

  /** The distance helps to tell shops with the same name apart. */
  #createHit({ spot, rank }: SearchEntry, player: Point): HTMLButtonElement {
    if (rank === 0) return this.#guide.createSpotButton(spot);
    const distance = formatDistance(distanceBetween(player, spot));
    return this.#guide.createSpotButton(spot, `${spot.hint}, ${distance}`);
  }
}
