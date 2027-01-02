import { element } from '../phone/elements';

export interface ChoiceOption<Id extends string> {
  id: Id;
  /** Capital letter on the keyboard */
  key: string;
  text: string;
}

export interface ChoiceSettings<Id extends string> {
  label: string;
  /** Writes the question above the answers, for a question that nobody speaks. */
  isLabelShown?: boolean;
  options: readonly ChoiceOption<Id>[];
  onPick: (id: Id) => void;
}

/** Question to the player with a few answers, by key and by touch. Does not block the controls. */
export class ChoiceQuestion<Id extends string> {
  readonly #box: HTMLDivElement;
  readonly #settings: ChoiceSettings<Id>;

  constructor(settings: ChoiceSettings<Id>) {
    this.#settings = settings;
    this.#box = element('div', { className: 'questionButtons', hidden: true });
    this.#box.setAttribute('role', 'group');
    this.#box.setAttribute('aria-label', settings.label);
    if (settings.isLabelShown) this.#box.append(element('strong', { textContent: settings.label }));
    this.#box.append(...settings.options.map((option) => this.#createButton(option)));
    document.body.append(this.#box);
    // While the question is open its keys belong to it alone
    window.addEventListener(
      'keydown',
      (event) => {
        this.#pickByKey(event);
      },
      true,
    );
  }

  get open(): boolean {
    return !this.#box.hidden;
  }

  set open(isOpen: boolean) {
    this.#box.hidden = !isOpen;
  }

  #createButton({ id, key, text }: ChoiceOption<Id>): HTMLButtonElement {
    const button = element('button', { tabIndex: -1 });
    button.append(element('kbd', { textContent: key }), text);
    button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      event.stopPropagation();
      this.#settings.onPick(id);
    });
    return button;
  }

  #pickByKey(event: KeyboardEvent): void {
    if (!this.open) return;
    const option = this.#settings.options.find(({ key }) => event.code === `Key${key}`);
    if (!option) return;
    event.stopImmediatePropagation();
    if (!event.repeat) this.#settings.onPick(option.id);
  }
}
