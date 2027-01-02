import type { DrawStationPart, StationLook } from './station-look';
import type { StationSite } from './station-site';
import { drawShell, wallsOf } from './survey-shell';
import { WallPlane, type StationWall } from './wall-plane';

const FRAME = 0xa39a8a;
const TOWER_X = -870;
const TOWER_Z = 310;
const TOWER_TURN = 0.2;

/** Pilasters at every second axis, low and high */
function drawPilasters(plane: WallPlane, wall: StationWall, [count, step]: [number, number]): void {
  for (let j = 0; j <= count; j += count > 1 ? 2 : 1)
    for (const [share, depth] of [
      [0.55, 0.5],
      [1, 0.3],
    ] as const)
      plane.add(
        'part',
        [
          Math.max(-wall.length / 2 + 0.4, Math.min(wall.length / 2 - 0.4, j * step - wall.length / 2)),
          wall.base + ((wall.eave - wall.base) * share) / 2,
          depth / 2,
        ],
        [0.8, (wall.eave - wall.base) * share, depth],
        0xc0b59f,
      );
}

function drawHallWall(site: StationSite, look: StationLook, wall: StationWall): void {
  const plane = new WallPlane(site, [wall.x, wall.z, wall.toX, wall.toZ]);
  const count = Math.max(1, Math.round(wall.length / 3.6));
  const step = wall.length / count;
  for (let j = 0; j < count; j++) {
    const along = (j + 0.5) * step - wall.length / 2;
    plane.window({ along, y: wall.base + 2.75, width: Math.min(2.1, step * 0.64), height: 3.7 }, FRAME, {
      bars: 4,
      rows: 7,
      out: 0.03,
    });
    if (wall.eave - wall.base > 6)
      plane.window({ along, y: wall.base + 5.45, width: Math.min(2.1, step * 0.64), height: 0.7 }, FRAME, {
        bars: 4,
        rows: 2,
        out: 0.03,
      });
  }
  drawPilasters(plane, wall, [count, step]);
  for (let along = 0; along < wall.length; along += 1.2)
    plane.add('part', [along - wall.length / 2 + 0.5, wall.eave - 0.4, 0.5], [0.14, 0.22, 1], 0x5b4a3a);
  plane.add('part', [0, wall.eave - 0.15, 0.4], [wall.length + 0.3, 0.3, 1], 0x77797a);
  if (wall.length > 7.9 && wall.z < 300)
    plane.quad(look.materials.roundhouseLetters, [-3.4, 3.4], [wall.eave + 0.1, wall.eave + 0.9], 0.5);
}

/** Water tower of 1906: octagonal shaft, projecting tank, light tent roof */
function drawWaterTower(site: StationSite): void {
  const [x, z, turn] = [TOWER_X, TOWER_Z, TOWER_TURN];
  const ground = site.groundAt(x, z);
  site.part('stOct', [x, ground + 3.6, z], [5.6, 8.4, 5.6], turn, 0xa39b8b);
  site.part('stOct', [x, ground + 0.4, z], [6.2, 1.6, 6.2], turn, 0x8f8778);
  site.part('stFlare', [x, ground + 8.3, z], [7.8, 1.7, 7.8], turn, 0x9c9484);
  site.part('stOct', [x, ground + 11.4, z], [7.5, 4.8, 7.5], turn, 0xaba392);
  for (const y of [9.15, 13.6]) site.part('stOct', [x, ground + y, z], [8, 0.35, 8], turn, 0xb9b1a0);
  site.part('stTent', [x, ground + 14.9, z], [8.9, 2.2, 8.9], turn, 0xe9e7e0);
  site.part('stCyl', [x, ground + 16.4, z], [0.5, 0.9, 0.5], 0, 0xd9d7d0);
  for (let side = 0; side < 8; side++) {
    const facing = turn + ((side + 0.5) * Math.PI) / 4;
    site.part(
      'part',
      [x + 3.35 * Math.sin(facing), ground + 7.6, z + 3.35 * Math.cos(facing)],
      [0.35, 1.6, 0.9],
      facing,
      0x8f8778,
    );
    if (side % 2)
      site.part(
        'pane',
        [x + 2.62 * Math.sin(facing), ground + 4.5, z + 2.62 * Math.cos(facing)],
        [0.7, 1.2, 1],
        facing,
        0xc6cdd0,
      );
  }
  site.part(
    'part',
    [x + 2.6 * Math.sin(turn + Math.PI / 8), ground + 1, z + 2.6 * Math.cos(turn + Math.PI / 8)],
    [1, 2, 0.2],
    turn + Math.PI / 8,
    0x4a4f4a,
  );
}

/** Roundhouse for locomotives and the water tower */
export const drawRoundhouse: DrawStationPart = (site, look) => {
  const id = look.place.buildings.roundhouse;
  const { remiseWall, flatGrey } = look.materials;
  drawShell(site, id, { wall: remiseWall, roof: flatGrey, flat: flatGrey });
  for (const wall of wallsOf(site.tile, id))
    if (wall.length > 2.9 && wall.eave > 5.5) drawHallWall(site, look, wall);
  drawWaterTower(site);
};
