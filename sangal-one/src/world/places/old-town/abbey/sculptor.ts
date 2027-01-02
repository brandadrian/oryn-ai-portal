import type { Material, MeshStandardMaterial } from 'three';
import type { Position } from '../../../../shared/geometry';
import type { LocalFrame, PlaceAt } from './local-frame';
import type { ShapedFaces } from './shaped-faces';

export const SAND = 0xbdb39d;
export const LIGHT = 0xcdc4b0;
export const DARK = 0xa49a86;
export const GOLD = 0xe2b23c;

export interface AbbeyMaterials {
  /** Stone with joints */
  stone: MeshStandardMaterial;
  plaster: MeshStandardMaterial;
  /** Sheet metal, for roofs and domes */
  sheet: MeshStandardMaterial;
  goldSheet: MeshStandardMaterial;
}

/** Radius at a height, and the colour of the band below it if it differs */
export type Ring = readonly [up: number, radius: number, color?: number];

export interface RingLook {
  sides: number;
  /** 2 is round, higher values are more and more square */
  roundness: number;
  color: number;
  material?: Material;
  /** Turn of the first corner */
  spin?: number;
}

type Grid = Position[][];

const ORIGIN: Position = [0, 0, 0];
const cornerOf = (grid: Grid, j: number, i: number): Position => grid[j]?.[i] ?? ORIGIN;
const difference = (from: Position, to: Position): Position => [
  from[0] - to[0],
  from[1] - to[1],
  from[2] - to[2],
];

function normalsOf(grid: Grid, sides: number): Position[][] {
  const normalAt = (j: number, i: number): Position => {
    const last = grid.length - 1;
    const [ax, ay, az] = difference(
      cornerOf(grid, j, (i + 1) % sides),
      cornerOf(grid, j, (i + sides - 1) % sides),
    );
    const [ux, uy, uz] = difference(
      cornerOf(grid, Math.min(last, j + 1), i),
      cornerOf(grid, Math.max(0, j - 1), i),
    );
    const normal: Position = [ay * uz - az * uy, az * ux - ax * uz, ax * uy - ay * ux];
    const length = Math.hypot(...normal) || 1;
    return normal.map((value) => value / length) as Position;
  };
  return grid.map((row, j) => row.map((_, i) => normalAt(j, i)));
}

/** Corners of every ring, the first corner repeated at the end */
function ringGrid(
  at: PlaceAt,
  [along, out]: readonly [number, number],
  rings: readonly Ring[],
  look: RingLook,
): Grid {
  const { sides, roundness, spin = 0 } = look;
  return rings.map(([up, radius]) =>
    Array.from({ length: sides + 1 }, (_, i) => {
      const angle = (i / sides) * 2 * Math.PI + spin;
      const [cosine, sine] = [Math.cos(angle), Math.sin(angle)];
      const reach = radius / (Math.abs(cosine) ** roundness + Math.abs(sine) ** roundness) ** (1 / roundness);
      return at(along + reach * cosine, up, out + reach * sine);
    }),
  );
}

/** Works with the shaped faces of the abbey: profiles, rings, lumps and figures. */
export class Sculptor {
  readonly faces: ShapedFaces;
  readonly materials: AbbeyMaterials;

  constructor(faces: ShapedFaces, materials: AbbeyMaterials) {
    this.faces = faces;
    this.materials = materials;
  }

  /** Round to square body from rings, smoothly shaded */
  rings(at: PlaceAt, [along, out]: readonly [number, number], rings: readonly Ring[], look: RingLook): void {
    const { sides, color, material = this.materials.sheet } = look;
    const lot = this.faces.lotOf(material);
    const tone = this.faces.colorOf(color);
    const grid = ringGrid(at, [along, out], rings, look);
    const normals = normalsOf(grid, sides);
    const textureWidth = sides > 12 ? 5 : 2;
    for (let j = 1; j < rings.length; j++) {
      const bandColor = rings[j]?.[2];
      const { r, g, b } = bandColor ? this.faces.colorOf(bandColor) : tone;
      for (let i = 0; i < sides; i++)
        for (const [row, column] of [
          [j - 1, i],
          [j - 1, i + 1],
          [j, i + 1],
          [j - 1, i],
          [j, i + 1],
          [j, i],
        ] as const) {
          lot.position.push(...cornerOf(grid, row, column));
          lot.normal.push(...cornerOf(normals, row, column));
          lot.color.push(r, g, b);
          lot.uv.push((column / sides) * textureWidth, (rings[row]?.[0] ?? 0) / 3);
        }
    }
  }

  /** Rounded lump: half widths across, up and out, leaning to the side by `tilt` */
  lump(
    frame: LocalFrame,
    [along, up, out]: readonly [number, number, number],
    [width, height, depth]: readonly [number, number, number],
    color: number,
    { material = this.materials.stone, tilt = 0 } = {},
  ): void {
    const rings: Ring[] = [];
    for (let i = 0; i <= 4; i++) {
      const angle = -Math.PI / 2 + (i * Math.PI) / 4;
      rings.push([up + height * Math.sin(angle), Math.max(0.01, width * Math.cos(angle))]);
    }
    const place = frame.moved(along, out);
    const squeeze = depth / width;
    const at: PlaceAt = (x, y, z) =>
      place.at(
        x * Math.cos(tilt) - (y - up) * Math.sin(tilt),
        up + x * Math.sin(tilt) + (y - up) * Math.cos(tilt),
        z * squeeze,
      );
    this.rings(at, [0, 0], rings, { sides: 6, roundness: 2, color, material });
  }

  ball(
    frame: LocalFrame,
    [along, up, out]: readonly [number, number, number],
    radius: number,
    color = GOLD,
    material = this.materials.goldSheet,
  ): void {
    const rings = Array.from({ length: 8 }, (_, i): Ring => {
      const angle = -Math.PI / 2 + (i * Math.PI) / 7;
      return [up + radius * Math.sin(angle), Math.max(0.01, radius * Math.cos(angle))];
    });
    this.rings(frame.at, [along, out], rings, { sides: 12, roundness: 2, color, material });
  }

  /** Saint with a robe, head and arms, sometimes with a hat */
  figure(
    frame: LocalFrame,
    [along, up, out]: readonly [number, number, number],
    height: number,
    color = 0x9c9484,
    hasHat = false,
  ): void {
    const scale = height / 2.6;
    const stone = this.materials.stone;
    // prettier-ignore
    const robe: Ring[] = [[up, 0.5 * scale], [up + 0.3 * scale, 0.46 * scale], [up + 1.1 * scale, 0.36 * scale], [up + 1.6 * scale, 0.44 * scale], [up + 2.02 * scale, 0.38 * scale], [up + 2.14 * scale, 0.13 * scale]];
    this.rings(frame.at, [along, out], robe, { sides: 8, roundness: 2, color, material: stone });
    this.lump(frame, [along, up + 2.34 * scale, out], [0.18 * scale, 0.24 * scale, 0.19 * scale], color);
    this.lump(
      frame,
      [along - 0.36 * scale, up + 1.5 * scale, out + 0.16 * scale],
      [0.15 * scale, 0.42 * scale, 0.24 * scale],
      color,
    );
    this.lump(
      frame,
      [along + 0.34 * scale, up + 1.72 * scale, out + 0.2 * scale],
      [0.16 * scale, 0.34 * scale, 0.28 * scale],
      color,
    );
    if (hasHat)
      this.rings(
        frame.at,
        [along, out],
        [
          [up + 2.44 * scale, 0.19 * scale],
          [up + 2.66 * scale, 0.2 * scale],
          [up + 2.95 * scale, 0.02],
        ],
        {
          sides: 6,
          roundness: 2,
          color,
          material: stone,
        },
      );
  }

  /** Triangle of a gable with its frame */
  gableField(
    frame: LocalFrame,
    [along, up, out]: readonly [number, number, number],
    [width, height]: readonly [number, number],
    color = LIGHT,
  ): void {
    frame.polygon(this.materials.stone, SAND, [
      [along - width / 2, up, out],
      [along + width / 2, up, out],
      [along, up + height, out],
    ]);
    const [length, slope] = [Math.hypot(width / 2, height), Math.atan2(height, width / 2)];
    frame.part('part', [along, up, out], [width + 0.25, 0.16, 0.5], color);
    for (const side of [-1, 1])
      frame.part(
        'part',
        [along + (side * width) / 4, up + height / 2 + 0.06, out],
        [length + 0.12, 0.16, 0.46],
        color,
        -side * slope,
      );
  }
}
