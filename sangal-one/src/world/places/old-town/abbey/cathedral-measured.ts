import type { Material } from 'three';
import type { Position } from '../../../../shared/geometry';
import type { AbbeyBuilding } from '../../../../content/schemas/abbey';
import { createPlacedSurface } from '../../../rendering/materials';
import { eachTriangleOfHouse } from '../surveyed-houses';
import { drawMeasuredFace, intoFrame, type AbbeyWork } from './abbey-work';
import type { LocalFrame } from './local-frame';

const PLASTER = 0xd3d1c9;

interface CathedralSurfaces {
  tiles: Material;
  copper: Material;
  plaster: Material;
}

type Corners = [Position, Position, Position];

const isInTower = (corners: readonly Position[]): boolean =>
  corners.every(([along, , out]) => Math.abs(along) > 5.3 && Math.abs(along) < 16.6 && Math.abs(out) < 5.9);
const isInRing = (
  corners: readonly Position[],
  middle: number,
  [inner, outer]: readonly [number, number],
): boolean =>
  corners.every(([along, , out]) => {
    const radius = Math.hypot(along - middle, out + 53);
    return radius > inner && radius < outer;
  });
const isOnTurret = (corners: readonly Position[], lowest: number): boolean =>
  corners.every(([along, up, out]) => Math.hypot(along, out + 104) < 3.6 && up > lowest);

/** Roof: the new towers and the front are drawn by hand, the roof edge moves back behind the new gable */
function drawRoof(work: AbbeyWork, frame: LocalFrame, surfaces: CathedralSurfaces, building: AbbeyBuilding) {
  const local = intoFrame(building);
  return (corners: Corners, normal: [number, number, number]): void => {
    const inFrame = corners.map(local);
    if (isInTower(inFrame) && ((inFrame[0]?.[1] ?? 0) > 37 || inFrame.some(([, up]) => up > 45))) return;
    const moved = corners.map((corner, i): Position => {
      const [along = 0, , out = 0] = inFrame[i] ?? [];
      if (Math.abs(along) > 7 || out < 1) return corner;
      const [x, , z] = frame.at(along, 0, 0.8);
      return [x, corner[1], z];
    }) as Corners;
    const isFlat = Math.hypot(normal[0], normal[2]) < 0.12 && (inFrame[0]?.[1] ?? 0) > 25;
    const material = isOnTurret(inFrame, 29.5) || isFlat ? surfaces.copper : surfaces.tiles;
    drawMeasuredFace(work, material, [moved, normal], 2.2);
  };
}

function isReplaced(inFrame: readonly Position[]): boolean {
  return (
    isInTower(inFrame) ||
    inFrame.every(([along, , out]) => Math.abs(along) < 7.2 && out > -5.4) ||
    (isInRing(inFrame, 2, [16.6, 19.6]) && inFrame.every(([along, up]) => along > 14.2 && up < 26)) ||
    (isInRing(inFrame, -2.7, [16.6, 19.6]) &&
      inFrame.every(([along, up]) => along < -15 && up < 26 && up > 8.8))
  );
}

function drawWall(work: AbbeyWork, surfaces: CathedralSurfaces, building: AbbeyBuilding) {
  const local = intoFrame(building);
  return (corners: Corners, normal: [number, number, number]): void => {
    const inFrame = corners.map(local);
    if (isReplaced(inFrame)) return;
    const isDrum =
      inFrame.every(([along, , out]) => Math.abs(out + 53) < 21 && Math.hypot(along, out + 53) < 22) &&
      inFrame.every(([, up]) => up > 25.9);
    const material = isOnTurret(inFrame, 29) ? surfaces.copper : isDrum ? surfaces.tiles : surfaces.plaster;
    drawMeasuredFace(work, material, [corners, normal], (inFrame[0]?.[1] ?? 0) > 25.9 ? 2.2 : 3);
  };
}

/** The measured triangles of the cathedral, without what is built anew by hand. */
export function drawMeasuredCathedral(work: AbbeyWork, frame: LocalFrame, building: AbbeyBuilding): void {
  const { tools } = work.site;
  const surfaces: CathedralSurfaces = {
    tiles: tools.roofTints[2] ?? tools.flatRoof,
    copper: createPlacedSurface(work.sculptor.materials.sheet.map, 0x7c9a8b),
    plaster: createPlacedSurface(tools.kit.plasters.get(14, false), PLASTER),
  };
  eachTriangleOfHouse(
    tools.survey,
    building.houseId,
    drawRoof(work, frame, surfaces, building),
    drawWall(work, surfaces, building),
  );
}
