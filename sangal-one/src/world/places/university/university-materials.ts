import { DoubleSide, MeshStandardMaterial } from 'three';
import type { Position } from '../../../shared/geometry';
import type { Random } from '../../../shared/random';
import { addGrain, paintTexture, type Context, type Fill } from '../../rendering/canvas-texture';
import type { ColoredFaces } from '../place-kit/colored-faces';
import { createPlaceSurface } from '../place-kit/place-surface';

export interface UniversityMaterials {
  concrete: MeshStandardMaterial;
  /** All signs on one picture, one row per sign */
  signs: MeshStandardMaterial;
  water: MeshStandardMaterial;
  bronze: MeshStandardMaterial;
  stone: MeshStandardMaterial;
}

/** One row of the picture with the signs */
export interface SignRow {
  text: string;
  textColor: string;
  color: string;
}

const ROW_PX = 128;

function paintConcrete(context: Context, fill: Fill, random: Random): void {
  fill(0, 0, 256, 256, '#dedcd6');
  for (let y = 0; y < 256; y += 12) {
    const grey = (206 + random() * 26) | 0;
    fill(0, y, 256, 12, `rgb(${grey},${grey},${grey - 6})`);
    fill(0, y, 256, 1.4, '#96948c70');
  }
  for (let i = 0; i < 12; i++)
    fill(random() * 256, random() * 256, 3 + random() * 9, 40 + random() * 120, '#6f6d6816');
  addGrain(context, 15, random);
}

function paintSigns(context: Context, fill: Fill, rows: readonly SignRow[]): void {
  rows.forEach(({ text, textColor, color }, i) => {
    fill(0, i * ROW_PX, 1024, ROW_PX, color);
    context.fillStyle = textColor;
    context.font = 'bold 84px Arial';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, 512, i * ROW_PX + 66, 960);
  });
}

export function createUniversityMaterials(random: Random, rows: readonly SignRow[]): UniversityMaterials {
  const concrete = createPlaceSurface(
    paintTexture(256, 256, (context, fill) => {
      paintConcrete(context, fill, random);
    }),
  );
  const signs = createPlaceSurface(
    paintTexture(1024, rows.length * ROW_PX, (context, fill) => {
      paintSigns(context, fill, rows);
    }),
    { roughness: 0.6 },
  );
  if (signs.map) signs.map.anisotropy = 8;
  return {
    concrete,
    signs,
    water: new MeshStandardMaterial({ color: 0x3f5f63, roughness: 0.12, metalness: 0.35 }),
    bronze: new MeshStandardMaterial({ color: 0x9a7a4c, roughness: 0.42, metalness: 0.55 }),
    stone: new MeshStandardMaterial({ color: 0x8f8f88, roughness: 0.95, side: DoubleSide }),
  };
}

/** Where a sign hangs: middle, direction, width and height, distance before the middle */
export interface SignPlace {
  at: Position;
  turn: number;
  size: readonly [width: number, height: number];
  out?: number;
  /** Share of the width of the picture that is shown, from the middle */
  part?: number;
}

/** Row `row` of the picture with the signs on a rectangle */
export function drawSign(
  faces: ColoredFaces,
  { signs, rows }: { signs: MeshStandardMaterial; rows: number },
  row: number,
  { at: [x, y, z], turn, size: [width, height], out = 0, part = 0.5 }: SignPlace,
): void {
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const point = (along: number, up: number): Position => [
    x + along * cos + out * sin,
    y + up,
    z - along * sin + out * cos,
  ];
  const top = 1 - row / rows;
  const bottom = 1 - (row + 1) / rows;
  faces.quad(
    signs,
    0xffffff,
    [
      point(-width / 2, -height / 2),
      point(width / 2, -height / 2),
      point(width / 2, height / 2),
      point(-width / 2, height / 2),
    ],
    [
      [0.5 - part, bottom],
      [0.5 + part, bottom],
      [0.5 + part, top],
      [0.5 - part, top],
    ],
  );
}
