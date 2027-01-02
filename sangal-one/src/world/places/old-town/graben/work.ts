import type { MeshStandardMaterial } from 'three';
import type { GrabenContent } from '../../../../content/schemas/graben';
import type { EastSite, SurveyedWall } from '../east-tools';
import type { LetterBoard } from './letters';
import { Plane } from './plane';
import type { StreetShapes } from './shapes';

/** Everything that the houses and the street furniture of Oberer Graben draw with */
export interface GrabenWork {
  site: EastSite;
  content: GrabenContent;
  letters: LetterBoard;
  shapes: StreetShapes;
  /** Walls that are drawn already */
  done: Set<SurveyedWall>;
  /** Awnings by colour */
  cloth: Map<number, MeshStandardMaterial>;
}

const middleDistance = ([x, z, endX, endZ]: SurveyedWall, atX: number, atZ: number): number =>
  Math.hypot((x + endX) / 2 - atX, (z + endZ) / 2 - atZ);

export const wallsOf = (work: GrabenWork, houseId: string): readonly SurveyedWall[] =>
  work.site.tools.survey.graben[houseId] ?? [];

export const planeOf = (work: GrabenWork, wall: SurveyedWall): Plane =>
  Plane.of(work.site, work.letters, wall);

/** Plane of the wall of a house whose middle is nearest to x, z. The wall counts as drawn. */
export function nearestWall(work: GrabenWork, houseId: string, x: number, z: number): Plane {
  const walls = wallsOf(work, houseId);
  const wall = walls.reduce((best, next) =>
    middleDistance(next, x, z) < middleDistance(best, x, z) ? next : best,
  );
  work.done.add(wall);
  return planeOf(work, wall);
}

/** Plain plaster on all walls of a house that were not drawn */
export function drawOtherWalls(work: GrabenWork, houseId: string, material: MeshStandardMaterial): void {
  for (const wall of wallsOf(work, houseId)) {
    if (work.done.has(wall)) continue;
    const plane = planeOf(work, wall);
    plane.quad(material, [-plane.length / 2, plane.length / 2], [plane.base - 0.3, plane.eave], 0.03);
  }
}
