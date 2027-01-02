import type { UniversityContent } from '../../../content/schemas/university';
import { CAMPUS_TURN, campusAt, HSG_GREEN } from './campus';
import type { UniversitySite } from './university-site';

const POST_COLOR = 0x7d8387;

/** Signpost with a lit panel on three tubes, by the terrace and at Dufourstrasse */
function drawSignpost(
  site: UniversitySite,
  [x, z]: readonly [number, number],
  turn: number,
  row: number,
): void {
  const { batch, tools, tile } = site;
  const y = tools.groundAt(x, z);
  const cos = Math.cos(turn);
  const sin = -Math.sin(turn);
  for (const along of [-0.62, 0.62])
    batch.part('part', [x + cos * along, y + 1.9, z + sin * along], [0.12, 3.8, 0.12], [turn, 0], POST_COLOR);
  batch.part('part', [x, y + 0.9, z], [0.09, 1.8, 0.09], [turn, 0], POST_COLOR);
  batch.part('part', [x, y + 2.75, z], [1.12, 1.7, 0.1], [turn, 0], 0xf2f3f0);
  site.sign(4, { at: [x, y + 3.1, z], turn, size: [1, 0.55], out: 0.07, part: 0.14 });
  site.sign(row, { at: [x, y + 2.35, z], turn, size: [1.02, 0.2], out: 0.07, part: 0.48 });
  tile.trunks.push([x, z, 0.6]);
}

/** Lettering on a low concrete wall at Dufourstrasse */
function drawLetteringWall(site: UniversitySite): void {
  const { batch, tools, tile } = site;
  const [x, z, turn] = [-227.2, -801.6, -2.3];
  const y = tools.groundAt(x, z);
  batch.part('part', [x, y + 0.75, z], [6.2, 1.7, 0.35], [turn, 0], 0xd0ccc2);
  site.sign(0, { at: [x, y + 0.95, z], turn, size: [5.4, 0.72], out: 0.2 });
  for (let share = -1; share <= 1; share += 0.5)
    tile.trunks.push([x + Math.cos(turn) * 2.9 * share, z - Math.sin(turn) * 2.9 * share, 0.5]);
}

export function drawEntrance(site: UniversitySite): void {
  drawSignpost(site, [-231.5, -806.5], -2.4, 0);
  drawSignpost(site, campusAt(9.4, 15), CAMPUS_TURN + Math.PI, 0);
  drawLetteringWall(site);
}

function drawLibrarySign(site: UniversitySite): void {
  const { batch, tools, tile } = site;
  const [x, z, turn] = [-192.5, -866.5, -1.9];
  const y = tools.groundAt(x, z);
  const cos = Math.cos(turn);
  const sin = -Math.sin(turn);
  for (const along of [-0.62, 0.62])
    batch.part('part', [x + cos * along, y + 1.9, z + sin * along], [0.12, 3.8, 0.12], [turn, 0], POST_COLOR);
  batch.part('part', [x, y + 2.75, z], [1.12, 1.7, 0.1], [turn, 0], 0xf2f3f0);
  site.sign(4, { at: [x, y + 3.1, z], turn, size: [1, 0.55], out: 0.07, part: 0.14 });
  site.sign(2, { at: [x, y + 2.35, z], turn, size: [1.02, 0.24], out: 0.07, part: 0.4 });
  tile.trunks.push([x, z, 0.6]);
}

function drawFlags({ batch, tools, tile }: UniversitySite): void {
  for (let i = 0; i < 3; i++) {
    const x = -218.5 + i * 2.6;
    const z = -818.2 - i * 3.1;
    const y = tools.groundAt(x, z);
    batch.part('part', [x, y + 4.2, z], [0.11, 8.4, 0.11], [-2.4, 0], 0xd5d8d8);
    batch.part(
      'part',
      [x + 0.5, y + 6.5, z - 0.45],
      [1.25, 3, 0.03],
      [-2.4 + Math.PI / 2 + 1.6, 0],
      i === 1 ? 0xffffff : HSG_GREEN,
    );
    tile.trunks.push([x, z, 0.15]);
  }
}

const STOP = { x: -225.2, z: -817.2, turn: -2.29 };

/** Bus stop with a roof of glass */
function drawStop(site: UniversitySite): void {
  const { batch, tools, tile } = site;
  const { x, z, turn } = STOP;
  const y = tools.groundAt(x, z);
  const at = (along: number, out: number): [number, number] => [
    x + Math.cos(turn) * along + Math.sin(turn) * out,
    z - Math.sin(turn) * along + Math.cos(turn) * out,
  ];
  const put = (
    kind: string,
    [px, pz]: [number, number],
    height: number,
    size: [number, number, number],
    color: number,
  ): void => {
    batch.part(kind, [px, y + height, pz], size, [turn, 0], color);
  };
  for (const along of [-2, 0, 2]) put('part', at(along, -0.6), 1.25, [0.08, 2.5, 0.08], 0x474d50);
  put('pane', at(0, -0.62), 1.3, [3.9, 1.9, 1], 0xb9cdd2);
  put('part', at(0, 0.9), 2.55, [4.5, 0.1, 1.8], 0x596064);
  put('part', at(0, -0.15), 0.48, [2.6, 0.06, 0.4], 0xa9744a);
  put('part', at(0, -0.25), 0.24, [2, 0.45, 0.08], 0x474d50);
  const post = at(3.2, 0.9);
  put('part', post, 1.4, [0.08, 2.8, 0.08], 0xc9cdcf);
  put('part', post, 2.55, [1.25, 0.34, 0.06], 0xb5121b);
  for (const face of [turn, turn + Math.PI])
    site.sign(3, { at: [post[0], y + 2.55, post[1]], turn: face, size: [1.2, 0.3], out: 0.05 });
  put('part', post, 1.5, [0.45, 0.65, 0.06], 0xf2f2ee);
  for (const along of [-2, -1, 0, 1, 2]) tile.trunks.push([...at(along, -0.5), 0.35]);
  tile.trunks.push([...post, 0.15]);
}

/** Lettering on a light stele before the Square */
function drawStele(site: UniversitySite): void {
  const { batch, tools, tile } = site;
  const [x, z, turn] = [-199.6, -943.5, -1.45];
  const y = tools.groundAt(x, z);
  batch.part('part', [x, y + 0.8, z], [4.4, 1.3, 0.3], [turn, 0], 0xf4f6f4);
  site.sign(1, { at: [x, y + 0.85, z], turn, size: [4, 0.95], out: 0.17, part: 0.42 });
  for (const share of [-1, 0, 1])
    tile.trunks.push([x + Math.cos(turn) * 1.7 * share, z - Math.sin(turn) * 1.7 * share, 0.6]);
}

function drawBenches({ batch, tools, tile }: UniversitySite, benches: UniversityContent['benches']): void {
  for (const [x, z, turn] of benches) {
    const y = tools.groundAt(x, z);
    batch.part('part', [x, y + 0.45, z], [1.9, 0.07, 0.5], [turn, 0], 0xa06a42);
    for (const along of [-0.7, 0.7])
      batch.part(
        'part',
        [x + Math.cos(turn) * along, y + 0.21, z - Math.sin(turn) * along],
        [0.12, 0.44, 0.44],
        [turn, 0],
        0xc9c5bb,
      );
    tile.trunks.push([x, z, 0.5]);
  }
}

/** Library and Square: signs, benches, bicycles */
export function drawLibrary(site: UniversitySite, benches: UniversityContent['benches']): void {
  drawLibrarySign(site);
  drawFlags(site);
  drawStop(site);
  drawStele(site);
  drawBenches(site, benches);
  site.bicycles.drawRack(site, [-186.3, -934, 1.5], 14, 0.7);
}
