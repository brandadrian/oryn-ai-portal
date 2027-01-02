/** A new element with the given properties. */
export function element<Name extends keyof HTMLElementTagNameMap>(
  name: Name,
  properties: Partial<HTMLElementTagNameMap[Name]>,
): HTMLElementTagNameMap[Name] {
  return Object.assign(document.createElement(name), properties);
}

/** A button that works by mouse and by touch and does not keep the focus, so that the keys still steer the game. */
export function button(label: string, onPress: () => void): HTMLButtonElement {
  const result = element('button', { type: 'button', textContent: label, tabIndex: -1 });
  result.addEventListener('pointerdown', (event) => {
    event.stopPropagation();
  });
  result.addEventListener('click', () => {
    result.blur();
    onPress();
  });
  return result;
}

/** Marks an element that the arrow keys can reach. */
export function asItem(entry: HTMLButtonElement): HTMLButtonElement {
  entry.dataset.item = '';
  return entry;
}

export const titleBar = (title: string): HTMLElement =>
  element('div', { className: 'title', textContent: title });
