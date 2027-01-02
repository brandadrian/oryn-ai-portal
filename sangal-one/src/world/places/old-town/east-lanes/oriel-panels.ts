import type { Context, Fill } from '../../../rendering/canvas-texture';
import { paintTexture } from '../../../rendering/canvas-texture';
import { createPlacedSurface } from '../../../rendering/materials';
import type { PlaceTools } from '../../../building-kit/place-tools';

const FULL_TURN = 7;

/** Helpers for one field of a painted oriel panel, x is the middle of the field */
interface Field {
  context: Context;
  fill: Fill;
  x: number;
  index: number;
  width: number;
  disc: (x: number, y: number, radius: number, color: string) => void;
  leaf: (x: number, y: number, turn: number, color: string, size?: number) => void;
}

/** Panel of an oriel with `count` fields side by side, stored as a motif of the kit */
function addPanel(
  tools: PlaceTools,
  [name, ground, ink]: readonly [string, string, string],
  count: number,
  paint: (field: Field) => void,
): void {
  const picture = paintTexture(256, 96, (context, fill) => {
    const width = 256 / count;
    const disc: Field['disc'] = (x, y, radius, color) => {
      context.fillStyle = color;
      context.beginPath();
      context.arc(x, y, radius, 0, FULL_TURN);
      context.fill();
    };
    const leaf: Field['leaf'] = (x, y, turn, color, size = 1) => {
      context.fillStyle = color;
      context.beginPath();
      context.ellipse(x, y, 15 * size, 6 * size, turn, 0, FULL_TURN);
      context.fill();
    };
    fill(0, 0, 256, 96, ground);
    for (let index = 0; index < count; index++) {
      context.save();
      context.beginPath();
      context.rect(index * width, 0, width, 96);
      context.clip();
      paint({ context, fill, x: index * width + width / 2, index, width, disc, leaf });
      context.restore();
    }
  });
  tools.kit.motifs.add(name + ground + ink, '', '', createPlacedSurface(picture));
}

function drawBorder({ context, x, width }: Field, color: string): void {
  context.strokeStyle = color;
  context.lineWidth = 7;
  context.strokeRect(x - width / 2 + 4, 4, width - 8, 88);
}

/** Pomegranates and grapes in a wreath */
function drawFruit({ x, disc, leaf }: Field, color: string): void {
  for (let index = 0; index < 9; index++) {
    const turn = index * 0.7 + 0.2;
    leaf(x + 40 * Math.cos(turn), 48 + 26 * Math.sin(turn), turn, index % 2 ? '#3f7a4a' : '#2f6248', 1.15);
  }
  for (const [dx, y, radius] of [
    [0, 38, 15],
    [-20, 46, 11],
    [20, 46, 11],
    [-9, 62, 11],
    [10, 63, 11],
    [-30, 62, 7],
    [31, 61, 7],
    [0, 77, 8],
  ] as const) {
    disc(x + dx, y, radius, color);
    disc(x + dx - radius * 0.3, y - radius * 0.3, radius * 0.45, '#f0c05a');
  }
  for (let berry = 0; berry < 5; berry++) disc(x - 34 + berry * 17, 28 - 4 * (berry % 2), 5, '#c2453a');
}

/** Tendrils with red fruit */
function drawTendrils(field: Field): void {
  const { context, x, index, disc, leaf } = field;
  context.strokeStyle = '#3f8a5a';
  context.lineWidth = 8;
  context.beginPath();
  for (let step = 0; step < 22; step++) {
    const turn = step * 0.33;
    const radius = 30 - step * 1.2;
    context.lineTo(x + radius * Math.cos(turn), 48 + radius * Math.sin(turn));
  }
  context.stroke();
  for (let step = 0; step < 7; step++)
    leaf(
      x + 30 * Math.cos(step * 0.9),
      48 + 28 * Math.sin(step * 0.9),
      step * 0.9 + 0.6,
      step % 2 ? '#4f9a68' : '#2f6f4a',
    );
  for (let step = 0; step < 5; step++)
    disc(x + 22 * Math.cos(step * 1.3), 48 + 20 * Math.sin(step * 1.3), 6, '#cf6a55');
  disc(x, 48, index === 1 ? 10 : 8, index ? '#d9785f' : '#4f7aa8');
  drawBorder(field, '#a87868');
}

/** Three painted rosettes */
function drawRosette(field: Field): void {
  const { x, disc, leaf } = field;
  for (let step = 0; step < 8; step++)
    leaf(
      x + 20 * Math.cos((step * Math.PI) / 4),
      48 + 20 * Math.sin((step * Math.PI) / 4),
      (step * Math.PI) / 4,
      step % 2 ? '#3f7a4a' : '#b5382f',
      1.1,
    );
  disc(x, 48, 10, '#e0b03a');
  drawBorder(field, '#93503d');
}

/** Sea putti of the house zum Schwan: light figures on red */
function drawPutti(field: Field): void {
  const { x, index, disc, leaf } = field;
  leaf(x, 72, 0.1, '#5f7a80', 2.1);
  leaf(x - 16, 62, 0.9, '#a9b0a0', 1.3);
  disc(x + 4, 50, 13, '#e6c9a8');
  disc(x + 2 * (index - 1) * 4, 30, 9, '#ecd2b2');
  disc(x + 2 * (index - 1) * 4, 24, 8, '#b58a4a');
  leaf(x + 20, 46, -0.6, '#e6c9a8', 1);
  leaf(x - 14, 46, 0.6, '#e6c9a8', 1);
  leaf(x + 20, 66, 0.4, '#e6c9a8', 1.1);
  drawBorder(field, '#9a5148');
}

/** Zur Kugel: two warriors and the golden globe in the middle */
function drawGlobe(field: Field): void {
  const { fill, x, index, disc, leaf } = field;
  if (index === 1) {
    disc(x, 48, 37, '#d9ae4a');
    for (const [dx, y, turn, size] of [
      [-10, 38, 0.3, 1.4],
      [14, 56, -0.5, 1.3],
      [-6, 66, 0.1, 1],
    ] as const)
      leaf(x + dx, y, turn, '#4f7a9a', size);
    return;
  }
  fill(x - 34, 12, 68, 72, '#8f937c');
  fill(x + (index ? 8 : -26), 18, 20, 60, '#b9a88a');
  disc(x, 28, 8, '#d9b48c');
  fill(x - 8, 36, 16, 28, index ? '#a8583f' : '#5f7f8a');
  fill(x - 7, 62, 6, 20, '#c9a95a');
  fill(x + 2, 62, 6, 20, '#c9a95a');
  fill(x + 13, 18, 3, 62, '#d9c9a0');
  drawBorder(field, '#8a4a3c');
}

/** The painted panels of the oriels in the eastern lanes */
export function addOrielPanels(tools: PlaceTools): void {
  addPanel(tools, ['frucht', '#2f5668', '#d9962e'], 2, (field) => {
    drawFruit(field, '#d9962e');
    drawBorder(field, '#a23831');
  });
  addPanel(tools, ['frucht', '#2f6a72', '#cf9a3a'], 2, (field) => {
    drawFruit(field, '#cf9a3a');
    drawBorder(field, '#ab3a33');
  });
  addPanel(tools, ['laub', '#4a3532', '#3f8a5a'], 3, drawTendrils);
  addPanel(tools, ['rosette', '#d9b98a', '#3f7a4a'], 3, drawRosette);
  addPanel(tools, ['putten', '#7a2f2c', '#e6d9bd'], 3, drawPutti);
  addPanel(tools, ['welt', '#6e5a4c', '#c9a95a'], 3, drawGlobe);
}
