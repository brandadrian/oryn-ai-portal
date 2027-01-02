// Small display of the pictures per second, see FR-101
import { element } from '../phone/elements';

export function createFrameCounter(): { show: (isShown: boolean, rate: number | null) => void } {
  const display = element('div', { id: 'frameCounter', hidden: true });
  document.body.append(display);
  return {
    show: (isShown, rate) => {
      display.hidden = !isShown;
      if (rate !== null) display.textContent = `${String(rate)} Bilder/s`;
    },
  };
}
