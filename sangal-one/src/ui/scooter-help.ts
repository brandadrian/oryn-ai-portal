// Help line, buttons and dots on the small map for the rental scooters
import type { ScootersContent } from '../content/schemas/scooters';

type Texts = ScootersContent['texts'];

const DOT_COLOR = '#35b6ff';
const DOT_RADIUS = 2.2;
const DOT_RADIUS_RIDDEN = 3.4;
const MAP_RANGE_M = 80;

/** Wide space between key and text, as in the help lines of the other vehicles */
const GAP = '\u3000';

export type ScooterNearby = 'riding' | 'beside' | 'none';

/** Help line; null leaves it to the other vehicles */
export function scooterHelp(texts: Texts, nearby: ScooterNearby): string | null {
  if (nearby === 'riding')
    return `<strong>E</strong>${GAP}${texts.leave}${GAP}${GAP}<strong>H</strong>${GAP}${texts.ring}`;
  return nearby === 'beside' ? `<strong>E</strong>${GAP}${texts.rent}` : null;
}

export interface TouchButtons {
  enter: HTMLElement;
  horn: HTMLElement | null;
  radio: HTMLElement | null;
}

/** Changes the buttons the other vehicles labelled. A scooter has a bell and no radio */
export function labelScooterButtons(texts: Texts, nearby: ScooterNearby, buttons: TouchButtons): void {
  const isRiding = nearby === 'riding';
  if (isRiding) buttons.enter.textContent = texts.leaveButton;
  else if (nearby === 'beside') buttons.enter.textContent = texts.rentButton;
  if (buttons.horn) buttons.horn.textContent = isRiding ? texts.ringButton : texts.hornButton;
  if (buttons.radio) buttons.radio.style.display = isRiding ? 'none' : '';
}

export interface MapScooter {
  x: number;
  z: number;
  isShown: boolean;
  wasRidden: boolean;
}

export function drawScootersOnMap(
  canvas: CanvasRenderingContext2D,
  scooters: readonly MapScooter[],
  player: { x: number; z: number },
): void {
  canvas.fillStyle = DOT_COLOR;
  canvas.strokeStyle = '#fff';
  canvas.lineWidth = 0.8;
  for (const scooter of scooters) {
    if (!scooter.isShown || Math.hypot(scooter.x - player.x, scooter.z - player.z) > MAP_RANGE_M) continue;
    canvas.beginPath();
    canvas.arc(scooter.x, scooter.z, scooter.wasRidden ? DOT_RADIUS_RIDDEN : DOT_RADIUS, 0, Math.PI * 2);
    canvas.fill();
    canvas.stroke();
  }
}
