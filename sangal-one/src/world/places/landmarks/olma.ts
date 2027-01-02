import type { LandmarksContent } from '../../../content/schemas/landmarks';
import { hexNumber } from '../place-kit/house-looks';
import { ribbonWindow, type Facade } from './facade';
import type { Name } from './name-sheet';
import { facadesOf, type Site } from './site';

type Hall = LandmarksContent['halls'][number]['halls'][number];

const TRIM = 0x4d5458;
const NUMBER_SHARE = 85 / 96;
const FLAGS = [0x1e6b3e, 0xffffff, 0xd8a92c];

/** What the sign of a wall shows */
interface Sign {
  number: Name;
  /** The first one has the flags */
  isFirst: boolean;
}

/** Green sign on the wall, with a row of flags before the first one */
function drawSign(facade: Facade, site: Site, baseY: number, { number, isFirst }: Sign): void {
  const { length, eave, base } = facade;
  const width = Math.min(20, length * 0.45);
  const height = width / 8;
  const y = Math.min(eave - 0.3 - height, baseY + 1);
  site.materials.names.draw(site.faces, 'olma', [
    facade.at(-width / 2, y - base, 0.42),
    facade.at(width / 2, y - base, 0.42),
    facade.at(width / 2, y - base + height, 0.42),
    facade.at(-width / 2, y - base + height, 0.42),
  ]);
  const left = width / 2 + 0.8;
  const side = height * NUMBER_SHARE;
  site.materials.names.draw(site.faces, number, [
    facade.at(left, y - base, 0.42),
    facade.at(left + side, y - base, 0.42),
    facade.at(left + side, y - base + height, 0.42),
    facade.at(left, y - base + height, 0.42),
  ]);
  facade.put('part', [0, y + height / 2, 0.3], [width + 0.5, height + 0.4, 0.2], 0x174f2f);
  if (isFirst) drawFlags(facade, site);
}

function drawFlags(facade: Facade, { tools, batch, tile }: Site): void {
  for (let i = -3; i <= 3; i++) {
    const [x, , z] = facade.at(i * 3.2, 0, 7);
    const ground = tools.groundAt(x, z);
    batch.part('part', [x, ground + 4, z], [0.1, 8, 0.1], 0, 0xc9cdcf);
    batch.part('part', [x, ground + 6.4, z], [1.1, 2.9, 0.04], facade.wall.turn, FLAGS[(i + 3) % 3]);
    tile.trunks.push([x, z, 0.15]);
  }
}

/** Glass doors, pilasters and, on high halls, an upper ribbon window */
function drawBays(facade: Facade, [eaveY, height]: readonly [number, number]): void {
  const { length, base, eave } = facade;
  facade.row(5.2, (middle, index, width) => {
    facade.put('part', [middle - width / 2, (base + eaveY) / 2, 0.2], [0.3, eaveY - base, 0.3], 0xd8dad8);
    if (index % 5 === 2) facade.put('part', [middle, base + 1.5, 0.14], [2.6, 3, 0.2], 0x23292c);
  });
  if (height <= 12) return;
  const front = facade.shifted(0.26);
  ribbonWindow(front, eave - 2.2, [length * 0.84, 1.5], { color: 0x6f8894, fieldM: 2.6 });
  for (let middle = -length / 2 + 2.6; middle < length / 2; middle += 5.2)
    front.put('part', [middle, (eaveY + eave) / 2, 0.15], [0.22, eave - eaveY, 0.3], 0xbfc4c3);
}

function drawWall(facade: Facade, site: Site, color: number, sign: Sign | undefined): void {
  const { length, base, eave } = facade;
  const { concrete, glass, sheetMetal } = site.materials;
  const height = eave - base;
  if (length < 1 || height < 1) return;
  if (facade.wall.isRaised || length < 5 || height < 5) {
    facade.skin([base, eave], { material: sheetMetal, color });
    facade.put('part', [0, eave, 0.1], [length + 0.1, 0.25, 0.35], 0x5a6165);
    return;
  }
  const band = Math.min(base + 4.6, eave - 1.5);
  facade.skin([base, base + 0.6], { material: concrete, color: 0xcac8c2, out: 0.1 });
  facade.skin([base + 0.6, band], {
    material: glass,
    color: 0xffffff,
    out: 0.07,
    across: 2.6,
    up: band - base,
  });
  facade.skin([band, eave + 0.7], { material: sheetMetal, color, out: 0.3 });
  facade.put('part', [0, band, 0.2], [length + 0.5, 0.22, 0.5], TRIM);
  facade.put('part', [0, eave + 0.7, 0.2], [length + 0.6, 0.22, 0.55], TRIM);
  drawBays(facade, [band, height]);
  if (sign) drawSign(facade, site, band, sign);
}

/** Bright halls with sheet metal, a band of glass and the green sign on the longest street walls */
export function drawHall(site: Site, { house, color, signs, numbers }: Hall): void {
  const facades = facadesOf(site, house);
  const signed = facades
    .filter((facade) => facade.wall.isStreet && facade.length > 20)
    .sort((first, second) => second.length - first.length)
    .slice(0, signs);
  for (const facade of facades) {
    const index = signed.indexOf(facade);
    const number = numbers[Math.min(index, numbers.length - 1)];
    drawWall(facade, site, hexNumber(color), number && { number, isFirst: index === 0 });
  }
}
