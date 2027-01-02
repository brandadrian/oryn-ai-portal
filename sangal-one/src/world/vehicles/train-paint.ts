import type { CanvasTexture } from 'three';
import { FRONT } from './train-signs';
import { PICTURE_SIZE } from './picture-cards';

/** What is written on a train */
export interface TrainLettering {
  ref: string;
  destination: string;
  /** Name of the unit, for the side */
  unitName: string;
  /** Number of the unit in the fleet, 0 up */
  unit: number;
}

type Context = CanvasRenderingContext2D;

function fillRect(pen: Context, box: readonly [number, number, number, number], color: string): void {
  pen.fillStyle = color;
  pen.fillRect(...box);
}

/** The logo of the company: a slanted frame with the letters AB */
function paintMark(pen: Context, x: number, y: number, height: number): void {
  const width = height * 1.75;
  pen.lineWidth = height * 0.07;
  pen.strokeStyle = pen.fillStyle = '#fff';
  pen.beginPath();
  pen.moveTo(x + height * 0.3, y);
  pen.lineTo(x + width, y);
  pen.lineTo(x + width - height * 0.3, y + height);
  pen.lineTo(x, y + height);
  pen.closePath();
  pen.stroke();
  pen.font = 'italic bold ' + String(height * 0.82) + 'px Arial';
  pen.fillText('AB', x + height * 0.36, y + height * 0.54);
}

/** Paints everything a train carries: front sign, company name, side signs and unit numbers. */
export function paintTrainSigns(pen: Context, lettering: TrainLettering): void {
  pen.clearRect(0, 0, PICTURE_SIZE.width, PICTURE_SIZE.height);
  pen.textBaseline = 'middle';
  pen.textAlign = 'left';
  fillRect(pen, [FRONT[0], FRONT[1], 700, 128], '#0b0f12');
  pen.fillStyle = '#f4f8f2';
  pen.font = 'bold 96px Arial';
  pen.fillText(lettering.ref + '  ' + lettering.destination, 24, 68, 655);
  paintMark(pen, 790, 18, 92);
  paintMark(pen, 10, 154, 76);
  pen.font = '600 66px Arial';
  pen.fillStyle = '#fff';
  pen.fillText('Appenzeller Bahnen', 170, 194, 590);
  fillRect(pen, [0, 258, 512, 124], '#0b0f12');
  pen.fillStyle = '#ffb53a';
  pen.font = 'bold 78px Arial';
  pen.fillText(lettering.ref, 14, 322);
  pen.font = 'bold 62px Arial';
  pen.fillText(lettering.destination, 178, 322, 320);
  pen.fillStyle = '#fff';
  pen.font = '600 74px Arial';
  pen.fillText(lettering.unitName, 520, 322, 490);
  pen.font = 'bold 78px Arial';
  pen.fillText(String(4001 + lettering.unit), 4, 452, 190);
  pen.fillText(String(4101 + lettering.unit), 260, 452, 190);
}

/** Paints the picture of a train anew for its next run */
export function paintSignTexture(texture: CanvasTexture, lettering: TrainLettering): void {
  const pen = (texture.image as HTMLCanvasElement).getContext('2d');
  if (!pen) return;
  paintTrainSigns(pen, lettering);
  texture.needsUpdate = true;
}
