import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  MeshStandardMaterial,
  Object3D,
  TorusGeometry,
  type Group,
} from 'three';
import { createRandomFor } from '../../../shared/random';
import type { CityBatch } from '../../building-kit/city-batch';
import type { PlaceTools } from '../../building-kit/place-tools';
import type { DistrictTile } from '../place-kit/district-tile';
import { addInstances, type Instance } from './instances';

const FRAME_COLORS = [0x2f5f8a, 0xb33a2e, 0x3c4043, 0x2f7a4d, 0xe0dccf, 0xd8a22c, 0x7a3550];
const RACK_COLOR = 0x8b9094;
const PLACE_M = 0.62;
const RODS = [
  [-0.52, 0.35, -0.18, 0.78],
  [-0.52, 0.35, -0.05, 0.33],
  [-0.05, 0.33, -0.22, 0.9],
  [-0.05, 0.33, 0.4, 0.8],
  [-0.2, 0.78, 0.38, 0.86],
  [0.52, 0.35, 0.36, 1],
] as const;

/** A bicycle as one body with a colour per corner */
function createBicycle(): BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const pose = new Object3D();
  const tone = new Color();
  const add = (shape: BufferGeometry, color: number): void => {
    const flat = shape.toNonIndexed();
    positions.push(...(flat.attributes.position?.array ?? []));
    normals.push(...(flat.attributes.normal?.array ?? []));
    tone.set(color);
    for (let i = 0; i < (flat.attributes.position?.count ?? 0); i++) colors.push(tone.r, tone.g, tone.b);
  };
  for (const x of [-0.52, 0.52]) add(new TorusGeometry(0.33, 0.022, 4, 14).translate(x, 0.35, 0), 0x2a2b2c);
  for (const [fromX, fromY, toX, toY] of RODS) {
    const length = Math.hypot(toX - fromX, toY - fromY);
    pose.position.set((fromX + toX) / 2, (fromY + toY) / 2, 0);
    pose.rotation.set(0, 0, Math.atan2(toY - fromY, toX - fromX) - Math.PI / 2);
    pose.updateMatrix();
    add(new CylinderGeometry(0.02, 0.02, length, 5).applyMatrix4(pose.matrix), 0xffffff);
  }
  add(new BoxGeometry(0.26, 0.05, 0.13).translate(-0.23, 0.93, 0), 0x202224);
  add(new CylinderGeometry(0.014, 0.014, 0.5, 5).rotateX(Math.PI / 2).translate(0.35, 1.02, 0), 0x3a3d40);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  return geometry;
}

/** Bicycle racks, built once and placed as copies */
export class Bicycles {
  readonly #material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.2 });
  #geometry: BufferGeometry | undefined;

  /** A row of `count` stands, `full` is the share with a bicycle */
  drawRack(
    { tile, group, batch, tools }: { tile: DistrictTile; group: Group; batch: CityBatch; tools: PlaceTools },
    [x, z, turn]: readonly [number, number, number],
    count: number,
    full: number,
  ): void {
    const random = createRandomFor(x * 7);
    const dx = Math.cos(turn);
    const dz = -Math.sin(turn);
    const length = count * PLACE_M;
    const bicycles: Instance[] = [];
    for (let i = 0; i < count; i++) {
      const along = (i + 0.5) * PLACE_M - length / 2;
      const standX = x + dx * along;
      const standZ = z + dz * along;
      const y = tools.groundAt(standX, standZ);
      batch.part('part', [standX, y + 0.4, standZ], [0.05, 0.8, 0.05], [turn, 0], RACK_COLOR);
      batch.part(
        'part',
        [standX + Math.sin(turn) * 0.6, y + 0.4, standZ + Math.cos(turn) * 0.6],
        [0.05, 0.8, 0.05],
        [turn, 0],
        RACK_COLOR,
      );
      batch.part(
        'part',
        [standX + Math.sin(turn) * 0.3, y + 0.8, standZ + Math.cos(turn) * 0.3],
        [0.05, 0.05, 0.65],
        [turn, 0],
        RACK_COLOR,
      );
      if (random() < full)
        bicycles.push({
          at: [standX + dx * 0.28, y, standZ + dz * 0.28],
          turn: [0, turn + Math.PI / 2 + (random() - 0.5) * 0.12, 0.05],
          color: FRAME_COLORS[Math.floor(random() * 7)] ?? 0,
        });
    }
    if (bicycles.length) {
      this.#geometry ??= createBicycle();
      addInstances(group, { geometry: this.#geometry, material: this.#material }, bicycles);
    }
    const halfX = (Math.cos(turn) * length) / 2;
    const halfZ = (-Math.sin(turn) * length) / 2;
    for (let half = -1; half <= 1; half += 0.5) tile.trunks.push([x + halfX * half, z + halfZ * half, 0.7]);
  }
}
