import type { AviaryContent } from '../../../content/schemas/landmarks';
import { hexNumber } from '../place-kit/house-looks';
import type { Facade } from './facade';
import { facadesOf, type Site } from './site';

const EAVES_M = 0.5;
const SMALLEST_WALL_M = 4;

function drawWall(facade: Facade, site: Site, { baseM, postM, colors }: AviaryContent): void {
  const { base, eave, length } = facade;
  const { plaster, glass } = site.materials;
  const [wall, frame, edge] = [hexNumber(colors.wall), hexNumber(colors.frame), hexNumber(colors.edge)];
  const sill = Math.min(base + baseM, eave - 1);
  facade.put('part', [0, eave + 0.06, EAVES_M], [length + EAVES_M * 2, 0.34, EAVES_M + 0.3], edge);
  if (length < SMALLEST_WALL_M) {
    facade.skin([base, eave], { material: plaster, color: wall });
    return;
  }
  facade.skin([base, sill], { material: plaster, color: wall });
  facade.skin([sill, eave - 0.2], { material: glass, color: 0xffffff, across: postM, up: eave - sill });
  facade.put('part', [0, sill, 0.16], [length, 0.12, 0.2], frame);
  facade.row(postM, (middle, _index, width) => {
    facade.put('part', [middle - width / 2, (sill + eave) / 2, 0.14], [0.12, eave - sill, 0.14], frame);
  });
}

/** Low building with a flat roof at the pond, glazed between slender posts */
export function drawAviary(site: Site, aviary: AviaryContent): void {
  for (const facade of facadesOf(site, aviary.house)) drawWall(facade, site, aviary);
}
