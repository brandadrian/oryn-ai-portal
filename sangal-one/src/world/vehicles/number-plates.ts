// Picture with all number plates, two per row: the long back plate and the short front plate.
// Bodywork points the plate of a vehicle at its field, see bodywork.ts
import type { RoadVehiclesContent } from '../../content/schemas/road-vehicles';
import type { Context, Fill } from '../rendering/canvas-texture';

type Canton = RoadVehiclesContent['plates']['cantons'][number];
type Plates = RoadVehiclesContent['plates'];

const FIELD = { width: 512, height: 64 } as const;
const SWISS_RED = '#d8161f';
const GREEN = '#0f8a43';

/** The crest of the canton, painted into the shield at x */
const CRESTS: Record<Canton, (group: Context, fill: Fill, x: number, y: number) => void> = {
  SG: (_g, fill, x, y) => {
    fill(x, y, 40, 64, GREEN);
    fill(x + 12, y + 16, 9, 30, '#fff');
  },
  TG: (group, fill, x, y) => {
    fill(x, y, 40, 64, GREEN);
    group.fillStyle = '#fff';
    group.beginPath();
    group.moveTo(x, y + 10);
    group.lineTo(x + 34, y + 10);
    group.lineTo(x, y + 48);
    group.fill();
  },
  AR: (_g, fill, x, y) => {
    fill(x, y, 40, 64, '#fff');
    fill(x + 9, y + 20, 15, 20, '#111');
  },
};

function shield(group: Context, x: number, y: number, draw: () => void): void {
  group.save();
  group.beginPath();
  group.moveTo(x, y + 12);
  group.lineTo(x + 32, y + 12);
  group.lineTo(x + 32, y + 34);
  group.quadraticCurveTo(x + 30, y + 46, x + 16, y + 52);
  group.quadraticCurveTo(x + 2, y + 46, x, y + 34);
  group.closePath();
  group.clip();
  draw();
  group.restore();
  group.stroke();
}

/** Text of plate i, such as "SG 712 345" */
export function plateText(plates: Plates, i: number): string {
  const canton = plates.cantons[i % plates.cantons.length] ?? 'SG';
  const numbers: Partial<Plates['numbers']> = plates.numbers;
  const { first, step } = numbers[canton] ?? { first: 0, step: 0 };
  return `${canton} ${String(first + i * step).replace(/(...)$/, ' $1')}`;
}

function paintPlate(group: Context, fill: Fill, plates: Plates, i: number): void {
  const x = (i % 2) * FIELD.width;
  const y = (i >> 1) * FIELD.height;
  const canton = plates.cantons[i % plates.cantons.length] ?? 'SG';
  group.lineWidth = 2.5;
  group.strokeStyle = '#26282a';
  group.strokeRect(x + 3, y + 2, 284, 60);
  group.strokeRect(x + 295, y + 2, 210, 60);
  group.lineWidth = 1;
  shield(group, x + 9, y, () => {
    fill(x + 9, y, 40, 64, SWISS_RED);
    fill(x + 22, y + 17, 7, 24, '#fff');
    fill(x + 14, y + 25, 23, 7, '#fff');
  });
  shield(group, x + 249, y, () => {
    CRESTS[canton](group, fill, x + 249, y);
  });
  group.fillStyle = '#101214';
  group.font = 'bold 42px Arial';
  const text = plateText(plates, i);
  group.fillText(text, x + 146, y + 34, 190);
  group.fillText(text, x + 400, y + 34, 194);
}

/** Paints the picture of the paintwork: white, with all number plates at the top. */
export function paintNumberPlates(plates: Plates) {
  return (group: Context, fill: Fill): void => {
    fill(0, 0, 1024, 1024, '#fff');
    group.textBaseline = 'middle';
    group.textAlign = 'center';
    for (let i = 0; i < plates.count; i++) paintPlate(group, fill, plates, i);
  };
}
