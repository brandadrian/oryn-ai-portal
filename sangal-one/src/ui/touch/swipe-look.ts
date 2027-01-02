/** A finger moves the view faster than the mouse */
const SWIPE_FACTOR = 1.6;

/** Swiping over the picture looks around. It is handed on as a mouse that is dragged. */
export function attachSwipeLook(canvasId: string): void {
  let finger: { id: number; x: number; y: number } | null = null;
  window.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType !== 'touch' || event.pointerId !== finger?.id) return;
      const movementX = (event.clientX - finger.x) * SWIPE_FACTOR;
      const movementY = (event.clientY - finger.y) * SWIPE_FACTOR;
      finger = { id: finger.id, x: event.clientX, y: event.clientY };
      window.dispatchEvent(new MouseEvent('mousemove', { buttons: 1, movementX, movementY }));
    },
    { passive: true },
  );
  window.addEventListener(
    'pointerdown',
    (event) => {
      const isOnPicture = event.target instanceof Element && event.target.id === canvasId;
      if (event.pointerType === 'touch' && isOnPicture)
        finger ??= { id: event.pointerId, x: event.clientX, y: event.clientY };
    },
    true,
  );
  const letGo = (event: PointerEvent) => {
    if (event.pointerId === finger?.id) finger = null;
  };
  window.addEventListener('pointerup', letGo, true);
  window.addEventListener('pointercancel', letGo, true);
}
