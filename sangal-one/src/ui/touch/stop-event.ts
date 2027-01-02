/** Keeps a touch on the controls away from the browser and from the picture behind. */
export function stopEvent(event: Event): void {
  event.preventDefault();
  event.stopPropagation();
}
