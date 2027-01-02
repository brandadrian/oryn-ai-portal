import type { BlumenbergplatzContent } from '../../../content/schemas/blumenbergplatz';
import type { Position } from '../../../shared/geometry';
import { drawPosterFace } from '../../building-kit/poster-pictures';
import { colorNumber } from '../../building-kit/wall-frame';
import type { Outline, Pair } from './levels';
import { DARK, drawMast, drawTube, type StreetSite } from './street-site';

type Content = BlumenbergplatzContent;

const WIRE = { height: 5.7, pair: [-0.3, 0.3], radius: 0.011, color: 0x1d2022, lanes: [-1.9, 1.9] } as const;
const SPAN_MAST = { height: 7.4, radius: 0.11, color: 0x737a7c, top: 6.9, sag: 6.1, wire: 0.012 };
const POLE = 0x4b5154;

/** Two wires of the trolley bus at `offset` metres beside the route */
function drawWires(site: StreetSite, route: Outline, offset: number): void {
  const along = route.map(([x, z], i) => {
    const [beforeX, beforeZ] = route[Math.max(0, i - 1)] ?? [0, 0];
    const [afterX, afterZ] = route[Math.min(route.length - 1, i + 1)] ?? [0, 0];
    const length = Math.hypot(afterX - beforeX, afterZ - beforeZ);
    const [normalX, normalZ] = [-(afterZ - beforeZ) / length, (afterX - beforeX) / length];
    return [x + normalX * offset, z + normalZ * offset, normalX, normalZ] as const;
  });
  for (const side of WIRE.pair)
    for (let i = 1; i < along.length; i++) {
      const [x, z, normalX, normalZ] = along[i - 1] ?? [0, 0, 0, 0];
      const [toX, toZ, toNormalX, toNormalZ] = along[i] ?? [0, 0, 0, 0];
      drawTube(
        site,
        [
          [x + normalX * side, site.groundAt(x, z) + WIRE.height, z + normalZ * side],
          [toX + toNormalX * side, site.groundAt(toX, toZ) + WIRE.height, toZ + toNormalZ * side],
        ],
        WIRE.radius,
        WIRE.color,
      );
    }
}

/** Wire across the street between two masts, hanging in the middle */
function drawSpan(site: StreetSite, [from, to]: readonly [Pair, Pair]): void {
  const look = { height: SPAN_MAST.height, radius: SPAN_MAST.radius, color: SPAN_MAST.color };
  const [fromY, toY] = [drawMast(site, from, look), drawMast(site, to, look)];
  const middle: Position = [(from[0] + to[0]) / 2, (fromY + toY) / 2 + SPAN_MAST.sag, (from[1] + to[1]) / 2];
  drawTube(site, [[from[0], fromY + SPAN_MAST.top, from[1]], middle], SPAN_MAST.wire, DARK);
  drawTube(site, [middle, [to[0], toY + SPAN_MAST.top, to[1]]], SPAN_MAST.wire, DARK);
}

export function drawTrolleyWires(site: StreetSite, { route, spans }: Content['trolleyWire']): void {
  for (const offset of WIRE.lanes) drawWires(site, route, offset);
  for (const span of spans) drawSpan(site, span);
}

/** Long shelter with a light roof, bench, poster and timetable */
function drawShelter(site: StreetSite, y: number, [[x, z], [toX, toZ]]: readonly [Pair, Pair]): void {
  const length = Math.hypot(toX - x, toZ - z);
  const turn = Math.atan2(-(toZ - z), toX - x);
  const [middleX, middleZ] = [(x + toX) / 2, (z + toZ) / 2];
  const body = site.body.moveTo([middleX, y, middleZ], turn);
  body
    .add('cube', 0xd8d6cc, [0, 2.86, 0], { size: [length, 0.16, 2.7] })
    .add('cube', 0x8b908f, [0, 2.76, 0], { size: [length - 0.1, 0.06, 2.6] })
    .add('cube', 0xb6bcbd, [0, 1.35, -1.15], { size: [length - 0.3, 2.5, 0.07] })
    .add('cube', 0x6e3f2e, [0, 0.48, -0.8], { size: [length * 0.6, 0.06, 0.42] });
  for (const share of [-0.48, -0.16, 0.16, 0.48])
    body
      .add('cube', POLE, [share * length, 1.4, 0.95], { size: [0.08, 2.8, 0.08] })
      .add('cube', POLE, [share * length, 1.4, -1.12], { size: [0.08, 2.8, 0.1] });
  for (const share of [-0.3, 0.3])
    body.add('cube', POLE, [share * length * 0.8, 0.24, -0.8], { size: [0.08, 0.48, 0.3] });
  body
    .add('cube', 0xa8332c, [length * 0.3, 1.55, -1.08], { size: [1.3, 1.5, 0.05] })
    .add('cube', 0xf0eee4, [-length * 0.25, 1.55, -1.08], { size: [1.2, 1.4, 0.05] });
  const { posters } = site.tools.kit;
  const poster = posters.shopWindows[Math.abs(Math.round(x + z)) % posters.shopWindows.length];
  const along = length * 0.3;
  const back = -1.08;
  if (poster)
    drawPosterFace(site.batch, posters, poster, {
      at: [
        middleX + along * Math.cos(turn) + back * Math.sin(turn),
        y + 1.55,
        middleZ - along * Math.sin(turn) + back * Math.cos(turn),
      ],
      turn,
      width: 0.98,
      out: 0.025,
    });
  for (let seat = -1; seat < 2; seat++)
    site.tools.addObstacle(
      {
        x: middleX - Math.sin(turn) * 1.1 + seat * length * 0.3 * Math.cos(turn),
        z: middleZ - Math.cos(turn) * 1.1 - seat * length * 0.3 * Math.sin(turn),
      },
      0.5,
    );
}

/** Bus stop with two shelters, the name on a mast and a ticket machine */
export function drawBusStop(site: StreetSite, stop: Content['busStop']): void {
  const y = site.groundAt(...stop.groundAt);
  for (const shelter of stop.shelters) drawShelter(site, y, shelter);
  const [signX, signZ] = stop.signAt;
  const height = drawMast(site, stop.signAt, { height: 3.1, radius: 0.05 });
  const name = site.tools.kit.signs.get(stop.name, stop.color, stop.textColor);
  for (const side of [-1, 1]) {
    const point = (along: number, up: number): Position => [
      signX + 0.3 * along + 0.04 * side,
      height + up,
      signZ + 0.95 * along,
    ];
    site.batch.quad(name, [point(-0.9, 2.5), point(0.9, 2.5), point(0.9, 2.8), point(-0.9, 2.8)]);
  }
  site.body
    .moveTo([signX, height, signZ], -1.27)
    .add('cube', 0xd23a2e, [0, 2.98, 0], { size: [0.6, 0.3, 0.05] });
  const [machineX, machineZ] = stop.ticketMachine;
  site.body
    .moveTo([machineX, site.groundAt(machineX, machineZ), machineZ], 0.3)
    .add('cube', 0x2f5d8a, [0, 0.85, 0], { size: [0.6, 1.7, 0.45] })
    .add('cube', 0xdfe5e6, [0, 1.25, 0.23], { size: [0.4, 0.4, 0.02] });
  site.tools.addObstacle({ x: machineX, z: machineZ }, 0.35);
}

/** Control cabinets, hydrant, bollards and a round waste column */
export function drawStreetFurniture(site: StreetSite, place: Content): void {
  const body = site.body;
  const at = ([x, z]: Pair, turn = 0): void => {
    body.moveTo([x, site.groundAt(x, z), z], turn);
  };
  for (const {
    at: place_,
    size: [width, height, depth],
    color,
    turn,
  } of place.cabinets) {
    at(place_, turn);
    body
      .add('cube', colorNumber(color), [0, height / 2, 0], { size: [width, height, depth] })
      .add('cube', 0x5a5f61, [0, height + 0.02, 0], { size: [width + 0.05, 0.05, depth + 0.05] });
    site.tools.addObstacle({ x: place_[0], z: place_[1] }, Math.max(width, depth) * 0.5);
  }
  at(place.hydrant);
  body
    .add('column', 0xb8342b, [0, 0.35, 0], { size: [0.26, 0.7, 0.26] })
    .add('ball', 0xb8342b, [0, 0.72, 0], { size: [0.28, 0.28, 0.28] });
  site.tools.addObstacle({ x: place.hydrant[0], z: place.hydrant[1] }, 0.2);
  for (const bollard of place.bollards) {
    at(bollard);
    body
      .add('column', 0x80878a, [0, 0.45, 0], { size: [0.13, 0.9, 0.13] })
      .add('column', 0xe9e7dc, [0, 0.8, 0], { size: [0.14, 0.1, 0.14] });
    site.tools.addObstacle({ x: bollard[0], z: bollard[1] }, 0.12);
  }
  at(place.wasteColumn);
  body
    .add('column', 0xa9b0af, [0, 1.1, 0], { size: [1.5, 2.2, 1.5] })
    .add('column', 0xdfe2df, [0, 2.28, 0], { size: [1.9, 0.2, 1.9] });
  site.tools.addObstacle({ x: place.wasteColumn[0], z: place.wasteColumn[1] }, 1);
}
