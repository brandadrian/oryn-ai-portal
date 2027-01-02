import { facadesOf, type Site } from './site';
import { ribbonWindow, type Facade } from './facade';
import type { LandmarkMaterials } from './materials';

const CONCRETE = 0xd6d2c8;
const EDGE = 0xa8a59c;
const PILASTER = 0xc2beb4;
const FRAME = 0x2e3335;
const GLASS = 0x6f838c;

interface Cube {
  floorM?: number;
  parapetM?: number;
  depthM?: number;
}

/** One storey of stacked exposed concrete: parapet pulled forward, deep glass with pilasters above */
function drawStorey(
  facade: Facade,
  concrete: LandmarkMaterials['concrete'],
  [low, height]: readonly [number, number],
  { parapetM = 1.25, depthM = 0.55 }: Cube,
): void {
  const length = facade.length;
  facade.skin([low, low + parapetM], { material: concrete, color: CONCRETE, out: depthM });
  facade.put('part', [0, low + parapetM - 0.06, depthM / 2], [length + depthM, 0.12, depthM], EDGE);
  facade.put(
    'pane',
    [0, low + (parapetM + height) / 2, 0.06],
    [length - 0.2, height - parapetM, 1],
    0x6f838c,
  );
  facade.put('part', [0, low + height - 0.14, 0.2], [length + 0.3, 0.28, 0.4], EDGE);
  facade.row(3.6, (middle, _index, width) => {
    const y = low + (parapetM + height) / 2;
    facade.put('part', [middle - width / 2, y, 0.2], [0.3, height - parapetM, 0.44], PILASTER);
    facade.put('part', [middle, y, 0.1], [0.07, height - parapetM, 0.1], FRAME);
    facade.put('part', [middle, low + height - 1, 0.1], [width, 0.06, 0.1], FRAME);
  });
}

function drawCube(facade: Facade, site: Site, cube: Cube = {}): void {
  const { length, base, eave } = facade;
  const { concrete } = site.materials;
  const { floorM = 4, depthM = 0.55 } = cube;
  const height = eave - base;
  if (length < 1) return;
  if (length < 2.6 || height < 2.2) {
    facade.skin([base, eave], { material: concrete, color: CONCRETE });
    return;
  }
  const count = Math.max(1, Math.round(height / floorM));
  const storey = height / count;
  for (let i = 0; i < count; i++) drawStorey(facade, concrete, [base + i * storey, storey], cube);
  facade.skin([eave - 0.2, eave + 0.75], { material: concrete, color: CONCRETE, out: depthM + 0.12 });
  facade.put(
    'part',
    [0, eave + 0.77, depthM / 2 - 0.1],
    [length + depthM * 2 + 0.3, 0.08, depthM + 0.6],
    0x8d8a82,
  );
}

/** Top cube: closed concrete over a set back ribbon window */
function drawTop(facade: Facade, site: Site): void {
  const { length, base, eave } = facade;
  const { concrete } = site.materials;
  if (length >= 20 && eave > 87.4) {
    facade.skin([82.3, eave + 0.5], { material: concrete, color: CONCRETE, out: 0.5, across: 5 });
    facade.put('part', [0, 82.26, 0.25], [length + 1, 0.1, 0.6], EDGE);
    ribbonWindow(facade, 81.2, [length - 1.2, 1.9], { color: 0x6f838c, fieldM: 1.8 });
  } else facade.skin([base, eave], { material: concrete, color: CONCRETE });
}

/** Middle cube with the far projecting parapet */
function drawMiddle(facade: Facade, site: Site): void {
  const { length, base } = facade;
  const { concrete } = site.materials;
  const low = Math.max(base, 74.1);
  const y = (low + 77.9) / 2;
  const height = 77.9 - low;
  if (base < 74) drawCube(facade.lowered(low), site, { floorM: 3.5 });
  facade.skin([77.9, 80.7], { material: concrete, color: CONCRETE, out: 1.15, across: 5 });
  facade.put('part', [0, 77.86, 0.6], [length + 2.2, 0.12, 1.2], EDGE);
  facade.put('pane', [0, y, 0.06], [length - 0.4, height, 1], GLASS);
  facade.skin([low, low + 0.7], { material: concrete, color: CONCRETE, out: 0.5 });
  facade.row(4.1, (middle, _index, width) => {
    facade.put('part', [middle - width / 2, y, 0.5], [0.45, height, 0.95], PILASTER);
    for (const share of [-0.25, 0.25])
      facade.put('part', [middle + share * width, y, 0.1], [0.08, height, 0.1], FRAME);
  });
  facade.put('part', [length / 2, y, 0.5], [0.45, height, 0.95], PILASTER);
}

function drawMainBuilding(site: Site): void {
  for (const facade of facadesOf(site, '77480283')) {
    if (facade.base > 79) drawTop(facade, site);
    else if (facade.eave > 79) drawMiddle(facade, site);
    else drawCube(facade, site, { floorM: 3.9, parapetM: 1.3, depthM: 0.6 });
  }
}

/** Main building of 1963 with its neighbours, the aula and the mensa */
export function drawUniversityBuildings(site: Site): void {
  drawMainBuilding(site);
  for (const facade of facadesOf(site, '77480279')) drawCube(facade, site, { floorM: 3.6 });
  for (const facade of facadesOf(site, '452838094')) {
    const { length, base, eave } = facade;
    facade.skin([base, eave + 0.5], {
      material: site.materials.concrete,
      color: CONCRETE,
      out: 0.12,
      across: 5,
    });
    if (length > 12) ribbonWindow(facade, eave - 1.1, [length - 2, 1.1]);
  }
  for (const facade of facadesOf(site, '77480247'))
    drawCube(facade, site, { floorM: 4.2, parapetM: 1.1, depthM: 0.8 });
}

export function drawUniversityWing(site: Site): void {
  for (const facade of facadesOf(site, '253800885')) drawCube(facade, site, { floorM: 3.6 });
}
