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
const STEEL = 0x2b2e30;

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

/** The seven stalls of the daily market, café tables and the bicycle stand. The benches are in street-things.json */
export function drawMarketStalls(site: MarketSite, props: StreetProps): void {
  STALLS.forEach(([x, z], i) => {
    props.stall([x, z, 0.49], i % 4, STALL_COLORS[i % 5] ?? STALL_COLORS[0]);
  });
  for (const [x, z] of [
    [-46, -194],
    [-41.5, -194.3],
    [-37, -194.6],
    [-32.5, -194.9],
  ] as const)
    props.terrace(x, z, 0xf3f1ea);
  drawBicycleStand(site, props);
}
