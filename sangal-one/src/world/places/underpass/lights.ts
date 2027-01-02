import type { UnderpassRoom } from '../../../domain/underpass/layout';
import { heightOn } from '../../../domain/levels/level-map';
import { LineFrame, type Position } from '../../../shared/geometry';
import type { Site } from './site';

const GRID_M = 2.7;
/** Steps of the grid in every direction, enough for the longest hall */
const GRID_REACH = 60;
/** Direction of the hall */
const HALL = { ux: 0.764, uz: 0.645 };
const WALL_DISTANCE_M = 0.7;
const LIGHT_COLOR = 0xfff4dc;
const LAMP_SIDES = 10;

/** Round lamp in the ceiling. */
export function drawLamp({ shapes }: Site, [x, y, z]: Position, radius: number): void {
  shapes.ring([x, y - 0.004, z], 0, radius * 0.8, 0xffffff, LAMP_SIDES);
  shapes.ring([x, y, z], radius * 0.8, radius * 1.15, 0xd9d5ca, LAMP_SIDES);
}

/** Lamps in a grid, each with a spot of light on the floor. */
export function drawLights(site: Site, room: UnderpassRoom): void {
  const grid = new LineFrame(middleOf(room), HALL.ux, HALL.uz);
  for (let i = -GRID_REACH; i < GRID_REACH; i++)
    for (let j = -GRID_REACH; j < GRID_REACH; j++) {
      const { x, z } = grid.pointAt(i * GRID_M, j * GRID_M);
      if (!hasRoomAround(room, x, z)) continue;
      drawLamp(site, [x, room.height + site.content.height - 0.02, z], 0.15);
      site.shapes.softSpot([x, room.height + 0.011, z], 1.7, LIGHT_COLOR);
    }
}

function middleOf({ outline }: UnderpassRoom) {
  const allX = outline.map(({ x }) => x);
  const allZ = outline.map(({ z }) => z);
  return {
    x: (Math.min(...allX) + Math.max(...allX)) / 2,
    z: (Math.min(...allZ) + Math.max(...allZ)) / 2,
  };
}

const hasRoomAround = (room: UnderpassRoom, x: number, z: number): boolean =>
  [
    [WALL_DISTANCE_M, 0],
    [-WALL_DISTANCE_M, 0],
    [0, WALL_DISTANCE_M],
    [0, -WALL_DISTANCE_M],
  ].every(([right = 0, down = 0]) => heightOn(room, x + right, z + down) !== null);
