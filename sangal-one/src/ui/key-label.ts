import { element } from './phone/elements';

/** Writes the name of a button and, with a keyboard, the key that does the same */
export function showKeyLabel(button: HTMLButtonElement, text: string, key: string): void {
  button.replaceChildren(text, ...(key ? [element('kbd', { textContent: key })] : []));
}
