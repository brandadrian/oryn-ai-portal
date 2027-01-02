// The blue furniture hall east of the stadium with its yellow entrance side and the green roof with solar panels
import type { CityBatch } from '../../building-kit/city-batch';
import { isInOutline } from '../../../shared/geometry';
import type { ColoredFaces } from '../place-kit/colored-faces';
import type { DistrictTile } from '../place-kit/district-tile';
import { drawMeasuredRoof, measuredWallsOf } from '../place-kit/measured-walls';
import type { PlaceWall } from '../place-kit/place-wall';
import type { StadiumMaterials } from './materials';
import { point, toPitch, toWorld } from './plan';

export const FURNITURE_HALL = '38960313';
const BLUE = 0x1a56a8;
const YELLOW = 0xf2c230;
const GREEN_ROOF = 0x747a48;
const TERRACE_FLOOR = 0x98958d;
const ROOF_Y = -2.68;
const ROW = { length: 11, width: 1.7, gapAlong: 3.5, gapAcross: 3.4, rise: 0.5 };
const ROWS = { fromAlong: 106, toAlong: 236, fromAcross: -54, toAcross: 44 };
/** Keeps the panels away from the edge of the roof */
const MARGIN_M = 4;
const GLASS_HEIGHT_M = 7.5;
/** The letters stand before the wall */
const NAME_OUT_M = 0.4;

interface Look {
  batch: CityBatch;
  faces: ColoredFaces;
  materials: StadiumMaterials;
}

/** The long wall at the slip road, where the customers go in */
const isEntranceSide = ({ length, centre, eave }: PlaceWall): boolean => {
  const [along, across] = toPitch(centre.x, centre.z);
  return eave > ROOF_Y - 1 && length > 60 && across > 20 && along < 150;
};
/** The wall towards the stadium */
const isStadiumSide = ({ length, centre, eave }: PlaceWall): boolean => {
  const [along] = toPitch(centre.x, centre.z);
  return eave > ROOF_Y - 1 && length > 50 && along < 105;
};

/** Where on the wall the name is seen from the street */
function streetEnd(wall: PlaceWall): number {
  const end = wall.length / 2 - 14;
  const acrossAt = (along: number): number => {
    const [x, , z] = wall.at(along, 0);
    return toPitch(x, z)[1];
  };
  return acrossAt(end) > acrossAt(-end) ? end : -end;
}

function drawName(
  faces: ColoredFaces,
  wall: PlaceWall,
  material: StadiumMaterials['hallNameBlue'],
  along: number,
): void {
  const [width, height] = [22, 5.5];
  const top = wall.height - 1.6;
  const [left, right] = [along - width / 2, along + width / 2];
  faces.quad(material, 0xffffff, [
    wall.at(left, top - height, NAME_OUT_M),
    wall.at(right, top - height, NAME_OUT_M),
    wall.at(right, top, NAME_OUT_M),
    wall.at(left, top, NAME_OUT_M),
  ]);
}

function drawWall({ batch, faces, materials }: Look, wall: PlaceWall): void {
  const half = wall.length / 2;
  if (wall.eave < ROOF_Y - 1) {
    wall.face(
      faces,
      { material: materials.concrete, color: TERRACE_FLOOR },
      [-half, half],
      [-2, wall.height],
    );
    return;
  }
  const isEntrance = isEntranceSide(wall);
  const color = isEntrance ? YELLOW : BLUE;
  wall.face(faces, { material: materials.clad, color }, [-half, half], [-2, wall.height + 0.8], {
    out: 0.15,
    across: 5,
  });
  wall.part(batch, 'part', [0, wall.height + 0.8, 0.1], [wall.length + 0.2, 0.25, 0.5], {
    color: isEntrance ? 0xd9a91f : 0x123f80,
  });
  if (!isEntrance) return;
  wall.face(
    faces,
    { material: materials.glass, color: 0xffffff },
    [-half + 6, half - 8],
    [0, GLASS_HEIGHT_M],
    {
      out: 0.25,
      across: 3,
      up: GLASS_HEIGHT_M / 2,
    },
  );
  for (let along = -half + 6; along <= half - 8; along += 9)
    wall.part(batch, 'part', [along, GLASS_HEIGHT_M / 2, 0.6], [0.5, GLASS_HEIGHT_M, 0.9], { color: YELLOW });
}

function drawSolarRows({ faces, materials }: Look, outlines: readonly (readonly number[])[]): void {
  const isOnRoof = (along: number, across: number): boolean => {
    const [x, z] = toWorld(along, across);
    return outlines.some((outline) => isInOutline(outline, x, z));
  };
  const y = ROOF_Y + 0.35;
  for (let along = ROWS.fromAlong; along < ROWS.toAlong; along += ROW.length + ROW.gapAlong)
    for (let across = ROWS.fromAcross; across < ROWS.toAcross; across += ROW.width + ROW.gapAcross) {
      const [alongEnd, acrossEnd] = [along + ROW.length, across + ROW.width];
      const isFree = [along - MARGIN_M, alongEnd + MARGIN_M].every((cornerAlong) =>
        [across - MARGIN_M, acrossEnd + MARGIN_M].every((cornerAcross) =>
          isOnRoof(cornerAlong, cornerAcross),
        ),
      );
      if (!isFree) continue;
      faces.quad(
        materials.solar,
        0xffffff,
        [
          point(along, acrossEnd, y),
          point(alongEnd, acrossEnd, y),
          point(alongEnd, across, y + ROW.rise),
          point(along, across, y + ROW.rise),
        ],
        [
          [0, 0],
          [ROW.length / 4, 0],
          [ROW.length / 4, 0.5],
          [0, 0.5],
        ],
      );
    }
}

/** Draws the hall with the tile that holds it. */
export function drawFurnitureHall(tile: DistrictTile, look: Look): void {
  const house = tile.houses.find(({ id }) => id === FURNITURE_HALL);
  if (!house) return;
  const walls = measuredWallsOf(tile, FURNITURE_HALL).filter(({ isRaised }) => !isRaised);
  for (const wall of walls) drawWall(look, wall);
  for (const wall of walls) {
    if (isEntranceSide(wall)) drawName(look.faces, wall, look.materials.hallNameBlue, wall.length / 2 - 16);
    if (isStadiumSide(wall)) drawName(look.faces, wall, look.materials.hallNameYellow, streetEnd(wall));
  }
  drawMeasuredRoof(tile, FURNITURE_HALL, look.faces, (_normal, height) =>
    height > ROOF_Y - 1 ? [look.materials.roofM, GREEN_ROOF, 6] : [look.materials.concrete, TERRACE_FLOOR, 6],
  );
  const outlines = house.f.map((line) => line.map((value, i) => value / 100 + (i % 2 ? tile.cz : tile.cx)));
  drawSolarRows(look, outlines);
}
