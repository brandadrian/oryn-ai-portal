import { ExtrudeGeometry, Shape, ShapeGeometry } from 'three';
import type { BlumenbergplatzContent } from '../../../content/schemas/blumenbergplatz';
import { colorNumber } from '../../building-kit/wall-frame';
import type { Outline, Pair } from './levels';
import { DARK, STEEL, drawMast, drawTube, turnOf, type StreetSite } from './street-site';

type Content = BlumenbergplatzContent;
type Signal = Content['trafficLights'][number]['signal'];

const ISLAND = { height: 0.13, below: 0.1, extra: 0.25, color: 0xbdb4a5, ovalCorners: 12 };
const HOUSING = 0x1b1f21;
const LAMP_M = 0.3;
const LAMPS: Record<Signal, readonly number[]> = {
  walk: [0x1f4a34, 0xd8392b],
  green: [0x35c46a, 0x4a3a14, 0x431814],
  red: [0x153a25, 0x4a3a14, 0xe0382a],
};
const UPRIGHT = Math.PI / 2;
const LIGHT_HEIGHT_M = 3.2;
const SIGN_MAST = { radius: 0.04, giveWayHeight: 2.9, roundAbove: 0.35, roundHeight: 2.5 };

const ovalOutline = ({
  at: [x, z],
  radii: [along, across],
  turn,
}: {
  at: Pair;
  radii: Pair;
  turn: number;
}): Pair[] =>
  Array.from({ length: ISLAND.ovalCorners }, (_, i) => {
    const angle = (i / ISLAND.ovalCorners) * Math.PI * 2;
    const [alongAt, acrossAt] = [along * Math.cos(angle), across * Math.sin(angle)];
    return [
      x + alongAt * Math.cos(turn) - acrossAt * Math.sin(turn),
      z + alongAt * Math.sin(turn) + acrossAt * Math.cos(turn),
    ];
  });

/** Raised traffic island with the given outline */
function drawIsland(site: StreetSite, outline: Outline): void {
  const shape = new Shape();
  outline.forEach(([x, z], i) => (i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)));
  const y = Math.min(...outline.map(([x, z]) => site.groundAt(x, z)));
  site.body.moveTo([0, 0, 0]);
  site.body.add(
    new ExtrudeGeometry(shape, { depth: ISLAND.height + ISLAND.extra, bevelEnabled: false }).rotateX(
      -Math.PI / 2,
    ),
    ISLAND.color,
    [0, y - ISLAND.below, 0],
  );
}

/** Head of a traffic light that looks along `facing` */
function drawHead(
  site: StreetSite,
  [x, y, z]: readonly [number, number, number],
  facing: Pair,
  signal: Signal,
): void {
  const lamps = LAMPS[signal];
  const height = lamps.length * LAMP_M + 0.08;
  const [facingX, facingZ] = facing;
  const body = site.body.moveTo([x + facingX * 0.2, y, z + facingZ * 0.2], turnOf(facing));
  body
    .add('cube', HOUSING, [0, height / 2, 0], { size: [0.3, height, 0.22] })
    .add('cube', 0xb9b8ac, [0, height / 2, -0.14], { size: [0.32, height, 0.05] });
  lamps.forEach((color, i) => {
    body
      .add('column', color, [0, 0.19 + i * LAMP_M, 0.12], { size: [0.2, 0.03, 0.2], pitch: UPRIGHT })
      .add('cube', HOUSING, [0, 0.31 + i * LAMP_M, 0.19], { size: [0.24, 0.02, 0.18] });
  });
}

function drawTrafficLight(
  site: StreetSite,
  { at, facing, signal, walk, arm }: Content['trafficLights'][number],
): void {
  const [x, z] = at;
  const y = drawMast(site, at, { height: arm ? 5.6 : LIGHT_HEIGHT_M + 0.6 });
  drawHead(site, [x, y + 2.55, z], facing, signal);
  if (walk) drawHead(site, [x, y + 2.2, z], walk, 'walk');
  site.body.moveTo([x, y, z]).add('cube', 0xe3b62b, [0, 1.05, 0.1], { size: [0.12, 0.2, 0.09] });
  if (arm) {
    const [armX, armZ] = arm;
    drawTube(
      site,
      [
        [x, y + 5.5, z],
        [x + armX, y + 5.9, z + armZ],
      ],
      0.05,
      STEEL,
    );
    drawHead(site, [x + armX, y + 4.75, z + armZ], facing, signal);
  }
}

/** Yellow and black post on an island with a blue arrow */
function drawIslandPost(site: StreetSite, { at: [x, z], facing }: Content['islandPosts'][number]): void {
  const y = site.groundAt(x, z);
  const body = site.body.moveTo([x, y, z], turnOf(facing));
  for (let i = 0; i < 5; i++)
    body.add('column', i % 2 ? DARK : 0xe8c234, [0, 0.25 + i * 0.2, 0], { size: [0.26, 0.2, 0.26] });
  body
    .add('cube', 0xf3f1e4, [0, 1.3, 0], { size: [0.3, 0.22, 0.24] })
    .add('column', 0x2a5fb0, [0, 1.72, 0.06], { size: [0.56, 0.03, 0.56], pitch: UPRIGHT })
    .limb([-0.1, 1.84, 0.09], [0.12, 1.6, 0.09], 0.03, 0xffffff);
  site.tools.addObstacle({ x, z }, 0.2);
}

function drawGiveWay(site: StreetSite, { at, facing }: Content['giveWaySigns'][number]): void {
  const y = drawMast(site, at, { height: SIGN_MAST.giveWayHeight, radius: SIGN_MAST.radius });
  const triangle = new Shape();
  triangle.moveTo(-0.42, 0.36);
  triangle.lineTo(0.42, 0.36);
  triangle.lineTo(0, -0.38);
  const plate = new ShapeGeometry(triangle);
  site.body
    .moveTo([at[0], y, at[1]], turnOf(facing))
    .add(plate, 0xd23a2e, [0, 2.5, 0.06])
    .add(plate, 0xf6f5ee, [0, 2.52, 0.07], { size: [0.66, 0.66, 0.66] });
}

function drawRoundSign(site: StreetSite, { at, facing, ring, inner }: Content['roundSigns'][number]): void {
  const height = SIGN_MAST.roundHeight;
  const y = drawMast(site, at, { height: height + SIGN_MAST.roundAbove, radius: SIGN_MAST.radius });
  site.body
    .moveTo([at[0], y, at[1]], turnOf(facing))
    .add('column', colorNumber(ring), [0, height, 0.06], { size: [0.6, 0.02, 0.6], pitch: UPRIGHT })
    .add('column', colorNumber(inner), [0, height, 0.075], { size: [0.44, 0.02, 0.44], pitch: UPRIGHT });
}

/** Islands, traffic lights, posts and signs of the crossing */
export function drawTrafficLights(site: StreetSite, place: Content): void {
  for (const island of place.islands)
    drawIsland(site, 'oval' in island ? ovalOutline(island.oval) : island.outline);
  for (const light of place.trafficLights) drawTrafficLight(site, light);
  for (const post of place.islandPosts) drawIslandPost(site, post);
  for (const sign of place.giveWaySigns) drawGiveWay(site, sign);
  for (const sign of place.roundSigns) drawRoundSign(site, sign);
}
