const SHOW_MS = 4000;

/** Subtitle of a call over the radio, at the bottom of the screen. */
export function showRadioCaption(text: string): void {
  const caption = document.createElement('p');
  caption.className = 'radioCaption';
  caption.setAttribute('role', 'status');
  caption.textContent = text;
  document.body.append(caption);
  window.setTimeout(() => {
    caption.remove();
  }, SHOW_MS);
}
