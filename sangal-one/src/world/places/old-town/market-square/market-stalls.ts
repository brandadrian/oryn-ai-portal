import { MarketFace } from './market-face';
import type { MarketSite } from './market-site';

/** Props of the streets that the former script street.js draws */
export interface StreetProps {
  stall: (place: [x: number, z: number, angle: number], kind: number, color: number) => void;
  /** Café tables with a dark umbrella */
  terrace: (x: number, z: number, color: number) => void;
  bicycle: (x: number, z: number, angle: number) => void;
}

const STALL_COLORS = [0x3f8a4a, 0xb64967, 0xd9ad2e, 0xaa3337, 0x375375] as const;
const STALLS = [
  [-138.6, -158.5],
  [-133.1, -161.4],
  [-122.2, -167.2],
  [-116.7, -170.1],
  [-105.8, -176],
  [-129.9, -155.2],
  [-108, -166.9],
] as const;
/** At the fountains as in OSM, under the trees set freely: x, z and turn */
const BENCHES = [
  [33.3, -154.6, 2.3],
  [33.2, -149.7, 0.5],
  [28, -150.1, -1],
  [28.2, -154.9, -2.6],
  [-51.9, -117.6, 2.2],
  [-54.8, -118.1, -2.7],
  [-56.9, -114.3, -1.2],
  [-53.3, -112.8, 0.2],
  [-69.3, -140.2, 1.2],
  [-65.3, -146.6, 1.3],
  [-75, -136.3, -0.6],
  [-67, -158.8, 1.3],
  [-93.4, -129.2, 0.5],
] as const;
const WOOD = 0x8a6242;
const FRAME = 0x33383a;
const STEEL = 0x2b2e30;

function drawBench(site: MarketSite, [x, z, angle]: readonly [number, number, number]): void {
  const y = site.tools.groundAt(x, z);
  const add = (
    along: number,
    [up, out]: [number, number],
    size: [number, number, number],
    color: number,
  ): void => {
    const at: [number, number, number] = [
      x + along * Math.cos(angle) + out * Math.sin(angle),
      y + up,
      z - along * Math.sin(angle) + out * Math.cos(angle),
    ];
    site.lumps.add('bank2', site.tools.shapes.cube, [at, size], color, [angle]);
  };
  for (let i = 0; i < 4; i++) add(0, [0.47, -0.18 + i * 0.13], [1.8, 0.05, 0.1], WOOD);
  for (let i = 0; i < 3; i++) add(0, [0.62 + i * 0.13, -0.27 - i * 0.03], [1.8, 0.09, 0.05], WOOD);
  for (const side of [-1, 1]) {
    add(side * 0.7, [0.23, 0], [0.07, 0.46, 0.42], FRAME);
    add(side * 0.7, [0.7, -0.25], [0.06, 0.5, 0.05], FRAME);
  }
  site.tools.addObstacle({ x, z }, 0.5);
}

/** Covered bicycle stand beside the department store */
function drawBicycleStand(site: MarketSite, props: StreetProps): void {
  const face = new MarketFace(site, [15, -186.4, 18.8, -169.2], site.tools.groundAt(17, -178), 'velo');
  for (let j = 0; j <= 4; j++) {
    const along = (j / 4 - 0.5) * 16.4;
    face.part([along, 1.25, -0.95], [0.08, 2.5, 0.08], STEEL);
    face.part([along, 1.25, 0.95], [0.08, 2.5, 0.08], STEEL);
  }
  face.part([0, 2.55, 0], [17.2, 0.12, 2.3], STEEL);
  face.part([0, 0.5, 0], [16.4, 0.06, 0.06], 0x8f9496);
  for (let j = 0; j < 8; j++) {
    const [x, , z] = face.at((j - 3.5) * 1.9, 0, 0);
    props.bicycle(x, z, face.turn + Math.PI / 2 + 0.1 * ((j % 3) - 1));
    site.tools.addObstacle({ x, z }, 0.6);
  }
}

/** The seven stalls of the daily market, benches, café tables and the bicycle stand */
export function drawMarketStalls(site: MarketSite, props: StreetProps): void {
  STALLS.forEach(([x, z], i) => {
    props.stall([x, z, 0.49], i % 4, STALL_COLORS[i % 5] ?? STALL_COLORS[0]);
  });
  for (const bench of BENCHES) drawBench(site, bench);
  for (const [x, z] of [
    [-46, -194],
    [-41.5, -194.3],
    [-37, -194.6],
    [-32.5, -194.9],
  ] as const)
    props.terrace(x, z, 0xf3f1ea);
  drawBicycleStand(site, props);
}
