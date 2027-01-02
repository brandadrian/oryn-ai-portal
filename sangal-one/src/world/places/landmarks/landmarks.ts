import type { LandmarksContent } from '../../../content/schemas/landmarks';
import type { PlaceTools } from '../../building-kit/place-tools';
import { ColoredFaces } from '../place-kit/colored-faces';
import type { Districts } from '../place-kit/district-tile';
import { setHouseLooks } from '../place-kit/house-looks';
import { tileKeyAt } from '../place-kit/place-surface';
import { drawArtMuseum } from './art-museum';
import { arenaObstacles, drawArena } from './arena';
import { drawAviary } from './aviary';
import { drawBenches } from './benches';
import { addShaft, drawCultureMuseum } from './culture-museum/culture-museum';
import { terraceObstacles } from './culture-museum/terrace-floor';
import { drawExhibitionHall } from './exhibition-hall';
import { paintGrounds, plantYoungTrees } from './grounds';
import { drawHospital } from './hospital';
import { drawInstitute } from './institute';
import { drawKirchhoferHouse } from './kirchhofer';
import { drawLamps, lampsPerTile } from './lamps';
import { drawLibraryAndSquare } from './library';
import { createLandmarkMaterials, type LandmarkMaterials } from './materials';
import { addObstacles } from './obstacles';
import { drawHall } from './olma';
import { drawFurniture, footbridgeStages, furniturePerTile } from './props';
import { drawRoofFields } from './roof-fields';
import type { Site } from './site';
import { drawTheatre } from './theatre';
import { drawTonhalle, type OldTownHall } from './tonhalle';
import { drawUniversityBuildings, drawUniversityWing } from './university';

interface Spot {
  x: number;
  z: number;
}

type OnTile = (spot: Spot, draw: (site: Site) => void) => void;

/** Draws on the tile of a spot, the faces are added to its group at the end */
const tileDrawer =
  (tools: PlaceTools, districts: Districts, materials: () => LandmarkMaterials): OnTile =>
  ({ x, z }, draw) => {
    districts.onTile(tileKeyAt(x, z), (tile, group, batch) => {
      const faces = new ColoredFaces();
      draw({ tools, districts, tile, batch, faces, materials: materials() });
      faces.addTo(group, false);
    });
  };

function addUniversity(onTile: OnTile, content: LandmarksContent): void {
  onTile({ x: -177, z: -806 }, drawUniversityBuildings);
  onTile({ x: -116, z: -793 }, drawUniversityWing);
  onTile({ x: -165, z: -914 }, drawLibraryAndSquare);
  onTile({ x: -165, z: -980 }, (site) => {
    drawBenches(site, content.benches);
  });
  onTile({ x: -47, z: -928 }, drawInstitute);
}

function addOlma(onTile: OnTile, { halls, exhibitionHall, arena }: LandmarksContent): void {
  for (const { at, halls: near } of halls)
    onTile(at, (site) => {
      for (const one of near) drawHall(site, one);
    });
  onTile(exhibitionHall.at, (site) => {
    drawExhibitionHall(site, exhibitionHall);
  });
  onTile(arena.at, (site) => {
    drawArena(site, arena);
  });
}

function addPark(onTile: OnTile, content: LandmarksContent): void {
  onTile(content.aviary.at, (site) => {
    drawAviary(site, content.aviary);
  });
  for (const furniture of furniturePerTile(content).values())
    onTile(furniture.at, (site) => {
      addShaft(site);
      drawFurniture(site, furniture);
    });
}

/** Landmarks in the west, north and east of the old town */
export function setUpLandmarks(
  tools: PlaceTools,
  districts: Districts,
  content: LandmarksContent,
  hall: OldTownHall,
): void {
  setHouseLooks(districts.houseLooks, content.houseLooks);
  let painted: LandmarkMaterials | undefined;
  const materials = (): LandmarkMaterials => (painted ??= createLandmarkMaterials(tools, content.labels));
  districts.onGround((tile, context, phase) => {
    if (phase) paintGrounds(tile, context, content.grounds);
    else plantYoungTrees(tile, content.youngTrees);
  });
  const onTile = tileDrawer(tools, districts, materials);
  addUniversity(onTile, content);
  addOlma(onTile, content);
  for (const lamps of lampsPerTile(content.lamps)) {
    const [first] = lamps;
    if (!first) continue;
    onTile(first, (site) => {
      drawLamps(site, lamps);
    });
  }
  onTile(content.cultureMuseum.at, (site) => {
    drawCultureMuseum(site, content.cultureMuseum);
  });
  for (const block of content.hospital)
    onTile(block.at, (site) => {
      drawHospital(site, block);
    });
  for (const roof of content.roofs)
    onTile(roof.at, (site) => {
      drawRoofFields(site, roof);
    });
  addPark(onTile, content);
  addObstacles(districts, footbridgeStages(content.footbridges));
  addObstacles(districts, arenaObstacles(content.arena));
  addObstacles(districts, terraceObstacles(content.cultureMuseum));
  onTile({ x: 264, z: -278 }, drawTheatre);
  onTile({ x: 346, z: -368 }, drawArtMuseum);
  onTile({ x: 275, z: -365 }, (site) => {
    drawKirchhoferHouse(site, content.kirchhofer);
  });
  if (hall.isHandBuilt) drawTonhalle(tools, materials(), hall);
}
