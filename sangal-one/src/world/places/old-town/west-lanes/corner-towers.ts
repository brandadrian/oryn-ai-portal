import { CylinderGeometry, LatheGeometry, SphereGeometry, Vector2, type BufferGeometry } from 'three';
import type { CityBatch } from '../../../building-kit/city-batch';
import type { TowerBodies } from './tower-bodies';

type RoofShape = readonly (readonly [radius: number, height: number])[];

/** Outlines of the tower roofs, in shares of the radius and of the height of the roof */
export const TOWER_ROOFS = {
  pointed: [
    [1.18, 0],
    [0.86, 0.13],
    [0.5, 0.42],
    [0.22, 0.74],
    [0.03, 1],
  ],
  onion: [
    [1.15, 0],
    [0.98, 0.1],
    [0.97, 0.24],
    [0.78, 0.4],
    [0.42, 0.52],
    [0.16, 0.62],
    [0.1, 0.74],
    [0.02, 1],
  ],
  lantern: [
    [1.14, 0],
    [1.06, 0.12],
    [0.98, 0.26],
    [0.72, 0.38],
    [0.5, 0.42],
    [0.5, 0.6],
    [0.62, 0.62],
    [0.52, 0.74],
    [0.2, 0.82],
    [0.03, 0.86],
    [0.02, 1],
  ],
} as const satisfies Record<string, RoofShape>;

export interface CornerTower {
  at: readonly [x: number, z: number];
  radius?: number;
  /** Sides, fewer than 13 give a polygon with flat walls */
  sides?: number;
  bottom: number;
  top: number;
  body: number;
  trim: number;
  /** Posts of a timber tower */
  beam?: number;
  sash?: number;
  roof?: keyof typeof TOWER_ROOFS;
  roofColor: number;
  roofHeight: number;
  storeys?: number;
  /** Direction to the street, only there are windows */
  out: readonly [x: number, z: number];
  windowWidth?: number;
  turn?: number;
}

type FullTower = Required<Omit<CornerTower, 'beam'>> & Pick<CornerTower, 'beam'>;

const withDefaults = (tower: CornerTower): FullTower => ({
  radius: 1.3,
  sides: 20,
  sash: 0xffffff,
  roof: 'pointed',
  storeys: 2,
  windowWidth: 0.62,
  turn: 0,
  ...tower,
});

const flatIfFew = (shape: BufferGeometry, sides: number): BufferGeometry => {
  if (sides >= 13) return shape;
  const flat = shape.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
};

function drawBody(bodies: TowerBodies, tower: FullTower): void {
  const { at, radius, sides, bottom, top, body, trim, turn } = tower;
  const ring = ([upper, lower]: readonly [number, number], height: number, y: number, color: number) => {
    const shape = new CylinderGeometry(upper, lower, height, sides, 1);
    shape.rotateY(turn);
    bodies.add(flatIfFew(shape, sides), [at[0], y, at[1]], color);
  };
  ring([radius, radius], top - bottom, (bottom + top) / 2, body);
  ring([radius * 1.07, radius * 0.72], 0.55, bottom - 0.27, trim);
  ring([radius * 0.72, radius * 0.22], 0.7, bottom - 0.9, trim);
  ring([radius * 1.1, radius * 1.1], 0.22, top, trim);
  const roof = new LatheGeometry(
    TOWER_ROOFS[tower.roof].map(([share, rise]) => new Vector2(share * radius, rise * tower.roofHeight)),
    sides,
  );
  roof.rotateY(turn);
  bodies.add(flatIfFew(roof, sides), [at[0], top + 0.1, at[1]], tower.roofColor);
  bodies.add(new SphereGeometry(0.13, 8, 6), [at[0], top + tower.roofHeight + 0.1, at[1]], 0xcfa23a);
  bodies.add(
    new CylinderGeometry(0.025, 0.025, 0.9, 5),
    [at[0], top + tower.roofHeight + 0.5, at[1]],
    0x3a3a36,
  );
  for (let storey = 1; storey < tower.storeys; storey++)
    ring([radius * 1.05, radius * 1.05], 0.14, bottom + storey * ((top - bottom) / tower.storeys), trim);
}

function drawWindows(batch: CityBatch, tower: FullTower): void {
  const { at, radius, sides, bottom, top, trim, turn, out } = tower;
  const storey = (top - bottom) / tower.storeys;
  const around = sides < 13 ? sides : 8;
  const reach = sides < 13 ? radius * Math.cos(Math.PI / sides) : radius;
  for (let level = 0; level < tower.storeys; level++)
    for (let side = 0; side < around; side++) {
      const angle = turn + ((side + 0.5) * 2 * Math.PI) / around;
      if (Math.sin(angle) * out[0] + Math.cos(angle) * out[1] < 0.05) continue;
      const width = Math.min(tower.windowWidth, 2 * reach * Math.sin(Math.PI / around) * 0.72);
      const y = bottom + (level + 0.54) * storey;
      const place = [
        at[0] + (reach + 0.03) * Math.sin(angle),
        y,
        at[1] + (reach + 0.03) * Math.cos(angle),
      ] as const;
      const size = [width, Math.min(1.45, storey * 0.56), 1] as const;
      batch.part('pane', place, size, [angle, 0]);
      batch.part('frame', place, size, [angle, 0], trim);
      batch.part('sash', place, size, [angle, 0], tower.sash);
      batch.part('frameFar', place, size, [angle, 0], trim);
    }
}

function drawPosts(batch: CityBatch, tower: FullTower, beam: number): void {
  const { at, radius, sides, bottom, top, turn, out } = tower;
  for (let side = 0; side < sides; side++) {
    const angle = turn + (side * 2 * Math.PI) / sides;
    if (sides < 13 && Math.sin(angle) * out[0] + Math.cos(angle) * out[1] > -0.2)
      batch.part(
        'part',
        [
          at[0] + (radius - 0.02) * Math.sin(angle),
          (bottom + top) / 2,
          at[1] + (radius - 0.02) * Math.cos(angle),
        ],
        [0.14, top - bottom, 0.1],
        [angle, 0],
        beam,
      );
  }
}

/** Round or polygonal corner tower: body, trims and roof in the shared bodies, windows and posts from the kit */
export function drawCornerTower(batch: CityBatch, bodies: TowerBodies, described: CornerTower): void {
  const tower = withDefaults(described);
  drawBody(bodies, tower);
  drawWindows(batch, tower);
  if (tower.beam) drawPosts(batch, tower, tower.beam);
}
