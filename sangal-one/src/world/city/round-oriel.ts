import { CylinderGeometry, type Material, type Object3D } from 'three';
import type { MeasuredWall } from '../../domain/city/old-town-walls';
import type { CityBatch } from '../building-kit/city-batch';
import { createSurface } from '../rendering/materials';
import { addMesh } from '../rendering/meshes';

/** House Bierfalken, with a round oriel at its corner */
export const ROUND_ORIEL_HOUSE = '404547804';
const RADIUS_M = 1.15;
const STONE = 0x9a9a92;
const COPPER = 0x6f8a80;
const WINDOW_TURNS = [-0.75, 0, 0.75];
const WINDOW_PARTS = [
  ['pane', undefined],
  ['frame', STONE],
  ['sash', undefined],
] as const;

/** Round oriel at the end of the front of a house, from the first floor up to the roof. */
export function drawRoundOriel(
  scene: Object3D,
  batch: CityBatch,
  [, , x, z, base, eave]: MeasuredWall,
  plaster: Material,
): void {
  const [bottom, top] = [base + 4, eave - 0.2];
  const ring = (
    radii: readonly [number, number],
    [middle, height]: readonly [number, number],
    material: Material,
  ) => {
    addMesh(scene, new CylinderGeometry(...radii, height, 20), material, [x, middle, z]);
  };
  ring([RADIUS_M, RADIUS_M], [(bottom + top) / 2, top - bottom], plaster);
  ring([RADIUS_M, 0.35], [bottom - 0.4, 0.8], plaster);
  ring([RADIUS_M + 0.14, RADIUS_M + 0.14], [top, 0.25], createSurface(null, STONE));
  ring([0.1, RADIUS_M + 0.2], [top + 0.65, 1.1], createSurface(null, COPPER));
  for (let floor = 0; floor < 4; floor++) {
    const up = bottom + 0.9 + floor * 3.1;
    if (up >= top - 1) continue;
    for (const turn of WINDOW_TURNS)
      for (const [kind, color] of WINDOW_PARTS) {
        const out = RADIUS_M + 0.02;
        const at = [x + out * Math.sin(turn), up + 0.5, z + out * Math.cos(turn)] as [number, number, number];
        batch.part(kind, at, [0.62, 1.5, 1], turn, color);
      }
  }
}
