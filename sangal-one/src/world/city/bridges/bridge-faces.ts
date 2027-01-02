import { Color, DoubleSide, Group, MeshStandardMaterial, Vector3, type ColorRepresentation } from 'three';
import type { LineFrame, Position } from '../../../shared/geometry';
import { addMesh, createGeometry } from '../../rendering/meshes';

export interface BridgeMaterials {
  body: MeshStandardMaterial;
  /** Ways are grainy and throw no shadow, otherwise they flicker */
  top: MeshStandardMaterial;
  fence: MeshStandardMaterial;
}

export interface PierSize {
  left: number;
  right: number;
  foot: number;
  top: number;
  /** Half of its length in the direction of the bridge */
  half?: number;
  /** How much wider it gets with every metre down */
  slope?: number;
}

type Layer = 'body' | 'top';
type Faces = [positions: number[], colors: number[]];

const FENCE_M = 1.05;
const BELOW_GROUND_M = 1.5;
const CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const;

/** Every corner has its own colour. */
export const createBridgeMaterial = (): MeshStandardMaterial =>
  new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.95 });

/** Collects the faces of all bridges of one tile. */
export class BridgeFaces {
  readonly #layers: Record<Layer, Faces> = { body: [[], []], top: [[], []] };
  readonly #fence: [positions: number[], uvs: number[]] = [[], []];
  readonly #tone = new Color();

  face(
    color: ColorRepresentation,
    [first, second, third, fourth]: readonly [Position, Position, Position, Position],
    layer: Layer = 'body',
  ): void {
    const { r, g, b } = this.#tone.set(color);
    const [positions, colors] = this.#layers[layer];
    positions.push(...first, ...second, ...third, ...first, ...third, ...fourth);
    for (let i = 0; i < 6; i++) colors.push(r, g, b);
  }

  /** Railing between two places, `from` and `to` are its place along the bridge in pictures. */
  railing(start: Position, end: Position, from: number, to: number): void {
    const above = ([x, y, z]: Position): Position => [x, y + FENCE_M, z];
    const [positions, uvs] = this.#fence;
    positions.push(...start, ...end, ...above(end), ...start, ...above(end), ...above(start));
    uvs.push(from, 0, to, 0, to, 1, from, 0, to, 1, from, 1);
  }

  /** Box between two places. */
  beam(start: Position, end: Position, [width, height]: readonly [number, number], color: number): void {
    const along = new Vector3(end[0] - start[0], end[1] - start[1], end[2] - start[2]).normalize();
    const side = new Vector3(-along.z, 0, along.x);
    if (side.lengthSq() < 0.01) side.set(1, 0, 0);
    side.normalize();
    const up = new Vector3().crossVectors(side, along).multiplyScalar(height / 2);
    side.multiplyScalar(width / 2);
    const corner = ([x, y, z]: Position, [i, j]: readonly [number, number]): Position => [
      x + side.x * i + up.x * j,
      y + side.y * i + up.y * j,
      z + side.z * i + up.z * j,
    ];
    for (const [index, edge] of CORNERS.entries()) {
      const next = CORNERS[(index + 1) % 4] ?? edge;
      this.face(color, [corner(start, edge), corner(start, next), corner(end, next), corner(end, edge)]);
    }
    const [first, second, third, fourth] = CORNERS;
    for (const at of [start, end])
      this.face(color, [corner(at, first), corner(at, second), corner(at, third), corner(at, fourth)]);
  }

  /** Narrow at the top and wider at the bottom. */
  pier(
    frame: LineFrame,
    { left, right, foot, top, half = 0.55, slope = 0.012 }: PierSize,
    color: number,
  ): void {
    const extra = (top - foot) * slope;
    const bottom = foot - BELOW_GROUND_M;
    const upper = [
      [-half, left],
      [half, left],
      [half, right],
      [-half, right],
    ] as const;
    const lower = [
      [-half - extra, left - extra],
      [half + extra, left - extra],
      [half + extra, right + extra],
      [-half - extra, right + extra],
    ] as const;
    for (const index of [0, 1, 2, 3] as const) {
      const next = ((index + 1) % 4) as typeof index;
      this.face(color, [
        frame.at(...lower[index], bottom),
        frame.at(...lower[next], bottom),
        frame.at(...upper[next], top),
        frame.at(...upper[index], top),
      ]);
    }
  }

  addTo(group: Group, { body, top, fence }: BridgeMaterials): void {
    for (const [[position, color], material] of [
      [this.#layers.body, body],
      [this.#layers.top, top],
    ] as const)
      if (position.length) addLayer(group, { position, color }, material).castShadow = material !== top;
    const [position, uv] = this.#fence;
    if (position.length) addLayer(group, { position, uv }, fence);
  }
}

function addLayer(group: Group, lists: Parameters<typeof createGeometry>[0], material: MeshStandardMaterial) {
  const geometry = createGeometry(lists);
  geometry.computeVertexNormals();
  return addMesh(group, geometry, material);
}
