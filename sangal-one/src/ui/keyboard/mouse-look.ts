import { lookTurn } from '../../domain/controls/looking';

/** Dragging the mouse with a pressed button looks around. */
export function attachMouseLook(
  isCovered: () => boolean,
  look: (turn: number, movementY: number) => void,
): void {
  window.addEventListener('mousemove', ({ buttons, movementX, movementY }) => {
    if (buttons && !isCovered()) look(lookTurn(movementX), movementY);
  });
}
