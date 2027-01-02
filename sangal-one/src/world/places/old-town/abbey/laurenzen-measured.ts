import type { Material, MeshStandardMaterial } from 'three';
import type { Position } from '../../../../shared/geometry';
import type { Random } from '../../../../shared/random';
import type { AbbeyBuilding } from '../../../../content/schemas/abbey';
import { paintTexture } from '../../../rendering/canvas-texture';
import { createPlacedSurface } from '../../../rendering/materials';
import { eachTriangleOfHouse } from '../surveyed-houses';
import { drawMeasuredFace, intoFrame, type AbbeyWork } from './abbey-work';
import { LAURENZEN_STONE } from './laurenzen-ornaments';

export interface LaurenzenSurfaces {
  white: Material;
  stone: Material;
  /** Glazed tiles of the high roof */
  glaze: MeshStandardMaterial;
}

type Corners = [Position, Position, Position];

const pickFrom = (random: Random, colors: readonly string[]): string =>
  colors[Math.floor(random() * colors.length)] ?? '';

function tileColor(random: Random, x: number, y: number): string {
  const [across, down] = [((((x + 4) / 256) % 1) + 1) % 1, (y + 4) / 272];
  const diamond = Math.abs(across - 0.5) * 2 + Math.abs(down - 0.5) * 2;
  const edge = Math.abs(diamond - 1);
  const [fromMiddleX, fromMiddleY] = [Math.abs(across - 0.5) * 256, Math.abs(down - 0.5) * 272];
  if (edge < 0.07) return pickFrom(random, ['#e0a034', '#d9922c', '#e8ac42']);
  if (edge < 0.15) return '#4a2c33';
  if (Math.max(fromMiddleX, fromMiddleY) < 30 && Math.min(fromMiddleX, fromMiddleY) < 15)
    return pickFrom(random, ['#e9ecec', '#a9c4e2', '#dfe6ea']);
  if (diamond > 1.72) return pickFrom(random, ['#e9ecec', '#a9c4e2']);
  return pickFrom(random, ['#2f7a5e', '#276b52', '#3a8768', '#245f4d']);
}

/** Glazed tiles: green field, yellow diamonds, white and blue crosses */
function createGlaze(random: Random): MeshStandardMaterial {
  const picture = paintTexture(256, 272, (_context, fill) => {
    for (let row = 0; row < 34; row++)
      for (let column = -1; column < 32; column++) {
        const [x, y] = [column * 8 + (row % 2) * 4, row * 8];
        fill(x, y, 8, 8, tileColor(random, x, y));
        fill(x, y + 6.5, 8, 1.5, '#0d1f1a66');
      }
  });
  const glaze = createPlacedSurface(picture, 0xffffff);
  glaze.roughness = 0.45;
  return glaze;
}

export function createLaurenzenSurfaces({ tools }: AbbeyWork['site']): LaurenzenSurfaces {
  const white = createPlacedSurface(tools.kit.plasters.get(12, false), 0xf0eee8);
  const stone = createPlacedSurface(tools.kit.plasters.get(18, true), LAURENZEN_STONE);
  return { white, stone, glaze: createGlaze(tools.random) };
}

const isInTower = (corners: readonly Position[]): boolean =>
  corners.every(([along, , out]) => Math.abs(along) < 4.9 && Math.abs(out) < 5);

/** The measured triangles of St. Laurenzen, without the tower, which is built by hand */
export function drawMeasuredLaurenzen(
  work: AbbeyWork,
  surfaces: LaurenzenSurfaces,
  building: AbbeyBuilding,
): void {
  const local = intoFrame(building);
  const { tools, batch } = work.site;
  const roof = (corners: Corners, normal: [number, number, number]): void => {
    const inFrame = corners.map(local);
    if (isInTower(inFrame) || (inFrame[0]?.[1] ?? 0) > 35) return;
    if (!inFrame.every(([, up]) => up > 19.5)) {
      drawMeasuredFace(work, tools.roofTints[0] ?? tools.flatRoof, [corners, normal], 2.2);
      return;
    }
    batch.triangle(
      surfaces.glaze,
      corners,
      inFrame.flatMap(([, up, out]) => [(out + 33.4) / 5.31, ((up - 20) * 1.4) / 5.6]),
    );
  };
  const wall = (corners: Corners, normal: [number, number, number]): void => {
    const inFrame = corners.map(local);
    if (isInTower(inFrame)) return;
    const [nx, , nz] = normal;
    const facesFront = Math.abs(nx * Math.sin(building.turn) + nz * Math.cos(building.turn)) > 0.7;
    const isStone =
      facesFront && inFrame.every(([along, , out]) => along > -21.6 && along < 4.2 && out < -30);
    drawMeasuredFace(work, isStone ? surfaces.stone : surfaces.white, [corners, normal]);
  };
  eachTriangleOfHouse(tools.survey, building.houseId, roof, wall);
}
