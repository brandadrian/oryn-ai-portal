import type { HouseDrawing } from './house-drawing';
import { Mason, type Opening } from '../../building-kit/masonry/mason';
import { drawPilaster } from './pilaster';
import { GROUND } from './storeys';
import { drawEntrance, NICHE, PORTAL, reliefOpenings } from './tower-entrance';
import { drawTowerTop, TOWER_RING } from './tower-top';
import { RoundSurface, type Span } from '../../building-kit/masonry/wall-surface';
import { drawWindowGroup, groupOpening, UPPER_FLOORS, type WindowGroup } from './windows';

const WINDOWS_PER_GROUP = 2;
/** Middles of the three groups of windows, as angles from the entrance */
const GROUP_ANGLES = [-49, 0, 49].map((degrees) => (degrees * Math.PI) / 180);
const PIER_TOP = 6.1;
/** Wide band with the name, it stands out of the round wall */
const TOWER_BAND: Span = [6.1, 7.9];
const TOWER_BAND_OUT_M = 0.24;
const LETTERS_M = { half: 5.3, height: 0.68 };

/** Smooth strips that frame the groups of windows */
function drawStrips(mason: Mason, [left, right]: Span): void {
  for (const along of [left - 0.3, right + 0.3])
    mason.block({ along: [along - 0.09, along + 0.09], up: [8.1, 14.1], out: [0, 0.07] });
}

function drawBand({ materials }: HouseDrawing, mason: Mason): void {
  const along = mason.surface.ends;
  mason.block({ along, up: TOWER_BAND, out: [0, TOWER_BAND_OUT_M] });
  mason.block({ along, up: [TOWER_BAND[1], 8.1], out: [0, TOWER_BAND_OUT_M + 0.14] });
  mason.block({ along, up: [6.02, 6.18], out: [0, TOWER_BAND_OUT_M + 0.06] });
  const up = (TOWER_BAND[0] + TOWER_BAND[1]) / 2 + 0.05;
  const letters = mason.with(materials.towerLetters);
  for (const layer of [0.02, 0.05])
    letters.picture(
      [-LETTERS_M.half, LETTERS_M.half],
      [up - LETTERS_M.height / 2, up + LETTERS_M.height / 2],
      TOWER_BAND_OUT_M + layer,
    );
}

/** Round tower: entrance between four fluted piers, band with the name, two floors and the drum above the roof */
export function drawTower(house: HouseDrawing): void {
  const { tower, foot } = house.content;
  const [x, z] = tower.centre;
  const circle = {
    centre: { x, z },
    radius: tower.radius,
    facing: (tower.facing * Math.PI) / 180,
    sweep: (tower.sweep * Math.PI) / 180,
  };
  const mason = new Mason(house.main, new RoundSurface(circle, foot), house.materials.stone);
  const groups = GROUP_ANGLES.map((angle): WindowGroup => ({
    along: angle * tower.radius,
    count: WINDOWS_PER_GROUP,
    rows: UPPER_FLOORS,
  }));
  const openings: Opening[] = [PORTAL, ...NICHE.sides, ...reliefOpenings(), ...groups.map(groupOpening)];
  const { ends } = mason.surface;
  mason.wall(ends, [GROUND, TOWER_RING], openings);
  const [inner, outer] = [PORTAL.along[1], NICHE.sides[1]?.along ?? ends];
  const piers: Span[] = [
    [ends[0], -outer[1]],
    [-outer[0], -inner],
    [inner, outer[0]],
    [outer[1], ends[1]],
  ];
  for (const pier of piers) drawPilaster(house, mason, pier, [GROUND, PIER_TOP - 0.16]);
  drawEntrance(house, mason);
  drawBand(house, mason);
  for (const group of groups) {
    drawStrips(mason, groupOpening(group).along);
    drawWindowGroup(house, mason, group);
  }
  drawTowerTop(house, circle);
}
