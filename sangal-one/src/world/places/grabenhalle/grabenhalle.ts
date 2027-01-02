import type { Material, Object3D } from 'three';
import type { GrabenhalleContent } from '../../../content/schemas/grabenhalle';
import { BodyCollector } from '../../building-kit/body-collector';
import type { CityBatch } from '../../building-kit/city-batch';
import type { PlaceTools } from '../../building-kit/place-tools';
import { WallFrame } from '../../building-kit/wall-frame';
import { createPlacedSurface } from '../../rendering/materials';
import { bodyShapes } from '../body-shapes';
import { wallLine, wallsOfMeasuredHouse, type MeasuredCity } from '../measured-walls';
import { EAVE_COLOR, STREET_FOOT_M, drawAnnex, drawGable, drawHallSide, type HallPictures } from './fronts';
import { createLogo, createMural, createPosters } from './paintings';
import { drawPorch } from './porch';
import { drawBicycles, drawChainPosts, drawCollectionPoint, drawGreenRoofs } from './street-things';

const PLASTER = 0x8f887c;
const LOW_EAVE_M = 8;
const RAISED = 8;

/** What the Grabenhalle needs from the old town around it */
export interface GrabenhalleSite {
  city: MeasuredCity;
  /** Roof tiles of the old town */
  darkTiles: Material;
  scene: Object3D;
}

function drawFronts(batch: CityBatch, city: MeasuredCity, pictures: HallPictures, houseId: string): void {
  for (const wall of wallsOfMeasuredHouse(city, houseId)) {
    const [x, z, toX, toZ, base] = wallLine(wall);
    const eave = wall[5] ?? 0;
    const frame = new WallFrame(batch, { from: { x, z }, to: { x: toX, z: toZ }, base, eave });
    const { length, height } = frame;
    if (length < 1.5 || height < 1.5) continue;
    const front = { frame, wall, pictures };
    if (eave < LOW_EAVE_M) {
      drawAnnex(front, (z + toZ) / 2);
      continue;
    }
    frame.part('part', [0, height - 0.14, 0.2], [length + 0.3, 0.26, 0.5], EAVE_COLOR);
    if (wall[RAISED]) drawGable(front);
    else if (length > 4.5 && length < 5.4 && base < STREET_FOOT_M) drawPorch(front);
    else drawHallSide(front);
  }
}

/** Grabenhalle, Unterer Graben 17: former gym with annexes, murals, posters, bicycles, posts with chains */
export function drawGrabenhalle(
  tools: PlaceTools,
  batch: CityBatch,
  site: GrabenhalleSite,
  content: GrabenhalleContent,
): void {
  const body = new BodyCollector(bodyShapes());
  const { sign } = content;
  const pictures: HallPictures = {
    mural: createMural(tools.random),
    posters: createPosters(content.posters),
    logo: createLogo(content.logo),
    sign: () => tools.kit.signs.get(sign.text, sign.color, sign.textColor),
    darkTiles: site.darkTiles,
    plaster: () => createPlacedSurface(null, PLASTER),
  };
  drawFronts(batch, site.city, pictures, content.houseId);
  drawGreenRoofs(batch, createPlacedSurface(tools.surfaces.grass.map, 0x9fb36a), content.greenRoofs);
  drawChainPosts(tools, body, content.chainPosts);
  drawBicycles(tools, body, content);
  drawCollectionPoint(tools, body, content);
  body.addTo(site.scene, tools.kit.materials.painted);
}
