import type { Group, Object3D } from 'three';
import type { KantonalbankContent } from '../../../content/schemas/kantonalbank';
import { createRandomFor } from '../../../shared/random';
import type { GroundHeight } from '../../building-kit/batch-meshes';
import { Mason } from '../../building-kit/masonry/mason';
import { sidesOf } from '../../building-kit/masonry/outline';
import { showNearby, type HouseCity } from '../../building-kit/nearby-details';
import { isMesh } from '../../rendering/meshes';
import type { BankDrawing, BankSide } from './bank-drawing';
import { drawGroundFloor } from './ground-floor';
import { createBankMaterials, readColors } from './materials';
import { drawSurveyedRest, type SurveyedTown } from './roof';
import { drawUpperFloors } from './upper-floors';

/** Distance between two ribs */
const BAY_M = 1.55;
const MAIN = 'kantonalbank';

/** All fronts of the content, ready to be drawn */
export const bankSides = ({ content, main, materials }: BankDrawing): BankSide[] =>
  content.lines.flatMap(({ name, points }) =>
    sidesOf(
      points.map(([x, z]) => ({ x, z })),
      0,
    ).map((side, index) => {
      const bays = Math.max(1, Math.round(side.length / BAY_M));
      return {
        ...side,
        mason: new Mason(main, side.surface, materials.concrete),
        entrance: content.entrances.find((place) => place.line === name && place.side === index),
        bays,
        bay: side.length / bays,
      };
    }),
  );

/** The whole building without the scene around it */
export function drawBank(bank: BankDrawing, town: SurveyedTown): void {
  const sides = bankSides(bank);
  drawSurveyedRest(bank, town, sides);
  for (const side of sides) {
    drawUpperFloors(bank, side);
    drawGroundFloor(bank, side);
  }
}

/** Headquarters of the Kantonalbank. It belongs to the old town, so it is drawn once and stays. */
export function addKantonalbank(
  scene: Object3D,
  content: KantonalbankContent,
  { town, groundAt, ...city }: HouseCity & { town: SurveyedTown; groundAt: GroundHeight },
): void {
  const colors = readColors(content);
  const materials = createBankMaterials(content, colors);
  let near: Group | undefined;
  const main = city.collect(MAIN, (_, mainBatch) => {
    near = city.collect(`${MAIN}-fein`, (__, nearBatch) => {
      const random = createRandomFor(content.houseId);
      drawBank({ main: mainBatch, near: nearBatch, materials, colors, content, groundAt, random }, town);
    });
  });
  for (const body of main.children)
    if (isMesh(body) && body.material === materials.concrete) body.castShadow = true;
  scene.add(main);
  const [x, z] = content.centre;
  if (near) scene.add(showNearby(near, { x, z }, city.detailDistance));
}
