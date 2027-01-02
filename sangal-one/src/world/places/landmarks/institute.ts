import type { Facade } from './facade';
import { facadesOf, type Site } from './site';

function drawWall(facade: Facade, site: Site): void {
  const { length, base, eave } = facade;
  if (length < 2) return;
  const count = Math.max(1, Math.round((eave - base) / 3.5));
  const storey = (eave - base) / count;
  for (let i = 0; i < count; i++) {
    const y = base + (i + 0.5) * storey;
    facade.put('part', [0, base + i * storey + 0.18, 0.2], [length, 0.42, 0.42], 0x3a4147);
    facade.row(1.55, (middle, index, width) => {
      if (!index)
        facade.wall.face(
          site.faces,
          { material: site.materials.greenGlass, color: 0xffffff },
          [-length / 2, length / 2],
          [i * storey + 0.35, i * storey + storey - 0.1],
          { out: 0.09, across: width * 4, up: storey * 2 },
        );
      facade.put('part', [middle - width / 2, y + 0.15, 0.18], [0.13, storey - 0.5, 0.34], 0x2a2f33);
    });
  }
  facade.put('part', [0, eave - 0.05, 0.25], [length + 0.3, 0.7, 0.55], 0x434b51);
}

/** Central institute building: dark steel frames, slanted greenish glass */
export function drawInstitute(site: Site): void {
  for (const facade of facadesOf(site, '56915671')) drawWall(facade, site);
}
