// Parked cars of a tile as models when the player is near, otherwise the plain ones (FR-122)
import { Color, Group, InstancedMesh, Matrix4, type Object3D } from 'three';
import type { ParkedCar } from '../../../domain/traffic/street-furniture';
import { PARKED_VAN, parkedShapes } from '../../../world/vehicles/car-shapes';
import { createParkedCars, type ParkedSpot } from '../../../world/vehicles/parked-cars';
import { PARKED_CARS } from '../../../world/vehicles/street-furniture';
import { gameModels } from '../core/game-models';
import { parts } from '../parts';

/** Distance from the tile up to which its cars are models */
const NEAR_DETAILED_M = 60;
const NEAR_SIMPLE_M = 25;
/** Circles that a van blocks: how far from its middle, and the radius */
const VAN_CIRCLES = [-1.8, -0.6, 0.6, 1.8] as const;
const VAN_RADIUS = 0.98;
const VAN_ROOM_M = 1.1;

interface ParkedTile {
  plain: InstancedMesh;
  shapes: readonly string[];
  /** The models, as soon as they were needed once */
  near: Group | null;
}
const tiles = new WeakMap<Group, ParkedTile>();

const vanCircles = ([x, z, angle]: ParkedCar) =>
  VAN_CIRCLES.map((along): [number, number, number] => [
    x + Math.sin(angle) * along,
    z - Math.cos(angle) * along,
    VAN_RADIUS,
  ]);

export function shapesOfParked(
  tile: number,
  cars: readonly ParkedCar[],
  gapAt: (x: number, z: number) => number,
): string[] {
  const hasRoom = (car: ParkedCar) => vanCircles(car).every(([x, z]) => gapAt(x, z) > VAN_ROOM_M);
  return parkedShapes(Math.abs(tile), cars.map(hasRoom));
}

/** The circles that are in the way of people and vehicles */
export const obstacleOf = (car: ParkedCar, shape: string | undefined): [number, number, number][] =>
  shape === PARKED_VAN ? vanCircles(car) : car[3];

const isInstanced = (object: Object3D | undefined): object is InstancedMesh =>
  object instanceof InstancedMesh;

export function prepareParkedModels(group: Group, shapes: readonly string[]): void {
  const plain = group.getObjectByName(PARKED_CARS);
  if (isInstanced(plain)) tiles.set(group, { plain, shapes, near: null });
}

function spotsOf({ plain, shapes }: ParkedTile, shape: string): ParkedSpot[] {
  return shapes.flatMap((one, i) => {
    if (one !== shape) return [];
    const spot = { matrix: new Matrix4(), color: new Color() };
    plain.getMatrixAt(i, spot.matrix);
    plain.getColorAt(i, spot.color);
    return [spot];
  });
}

async function build(tile: ParkedTile, group: Group): Promise<void> {
  const near = new Group();
  tile.near = near;
  near.visible = false;
  const shapes = [...new Set(tile.shapes)];
  const models = await Promise.all(shapes.map((shape) => gameModels().create(shape)));
  // Without all files the plain cars stay
  if (models.includes(null)) {
    tiles.delete(group);
    return;
  }
  models.forEach((model, i) => {
    if (model) near.add(...createParkedCars(model, spotsOf(tile, shapes[i] ?? '')));
  });
  group.add(near);
}

/** Called now and then for every tile with parked cars */
export function showParkedModels(group: Group, distance: number): void {
  const tile = tiles.get(group);
  if (!tile) return;
  const isNear = distance < (parts.levels.DETAIL.big ? NEAR_DETAILED_M : NEAR_SIMPLE_M);
  if (!tile.near) {
    if (isNear) void build(tile, group);
    return;
  }
  if (!tile.near.children.length || tile.near.visible === isNear) return;
  tile.near.visible = isNear;
  tile.plain.visible = !isNear;
  parts.renderer.R.shadowMap.needsUpdate = true;
}
