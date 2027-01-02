import { createPlacedSurface } from '../../../rendering/materials';
import type { Plane } from './plane';
import type { GrabenWork } from './work';

export interface GlassLook {
  /** Which shop window picture */
  kind: number;
  frame: number;
  /** Number of fields */
  fields?: number;
  /** Height of the upper light */
  top?: number;
  out?: number;
}

/** Glazed front with mullions from `from` to `to`, `low` to `high` */
export function drawGlass(
  work: GrabenWork,
  plane: Plane,
  [from, to]: readonly [number, number],
  [low, high]: readonly [number, number],
  look: GlassLook,
): void {
  const { kind, frame, fields = 2, top = 0.6, out = 0.07 } = look;
  const material = work.site.tools.kit.materials.shopWindows[kind];
  if (material) plane.quad(material, [from, to], [low, high], out, [Math.max(0.5, (to - from) / 3.2), 1]);
  for (let i = 0; i <= fields; i++)
    plane.part(
      [from + ((to - from) * i) / fields, (low + high) / 2, out + 0.06],
      [0.08, high - low, 0.09],
      frame,
    );
  for (const up of [low, high, high - top])
    plane.part([(from + to) / 2, up, out + 0.06], [to - from, 0.08, 0.09], frame);
}

export interface AwningShape {
  from: number;
  to: number;
  up: number;
  out: number;
  drop: number;
  color: number;
  /** Colour of the front edge if it differs */
  edge?: number;
}

/** Fabric awning with its arms */
export function drawAwning(
  work: GrabenWork,
  plane: Plane,
  { from, to, up, out, drop, color, edge }: AwningShape,
): void {
  let material = work.cloth.get(color);
  if (!material) {
    material = createPlacedSurface(null, color);
    work.cloth.set(color, material);
  }
  const { batch } = work.site;
  batch.quad(
    material,
    [
      plane.at3(from, up - drop, out),
      plane.at3(to, up - drop, out),
      plane.at3(to, up, 0.15),
      plane.at3(from, up, 0.15),
    ],
    1,
    1,
  );
  for (const end of [from, to])
    batch.triangle(
      material,
      [
        plane.at3(end, up - drop, out),
        plane.at3(end, up - 0.05, 0.15),
        plane.at3(end, up - drop - 0.02, 0.15),
      ],
      [0, 0, 1, 0, 1, 1],
    );
  plane.part([(from + to) / 2, up - drop - 0.02, out + 0.03], [to - from, 0.16, 0.06], edge ?? color);
  plane.part([(from + to) / 2, up + 0.06, 0.34], [to - from, 0.16, 0.3], edge ?? 0xd9dbd6);
  const spacing = Math.max(2.4, (to - from - 1) / Math.max(1, Math.round((to - from) / 3.4)));
  for (let along = from + 0.5; along < to; along += spacing)
    plane.part([along, up - drop * 0.5 - 0.12, out * 0.55], [0.05, 0.05, out * 0.9], 0x9a9d9b, 'trim');
}
