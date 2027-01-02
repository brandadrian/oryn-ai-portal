import { Group } from 'three';
import { BLACK, RED, WHITE, type StreetKit } from './pipo';

/** Folding stool with a thermos flask and a mug of coffee, it stands beside Pipo. */
export function createStool({ parts, shapes: { rod, cube } }: StreetKit): Group {
  const stool = new Group();
  const list = parts();
  for (const side of [-1, 1]) {
    list.bar(0x8d9498, [-0.17, 0.02, side * 0.14], [0.17, 0.42, side * 0.14], 0.022);
    list.bar(0x8d9498, [0.17, 0.02, side * 0.14], [-0.17, 0.42, side * 0.14], 0.022);
    list.bar(0x8d9498, [side * 0.17, 0.42, -0.16], [side * 0.17, 0.42, 0.16], 0.022);
    list.bar(0x8d9498, [side * 0.17, 0.02, -0.16], [side * 0.17, 0.02, 0.16], 0.022);
  }
  list
    .add(cube, 0x2f6484, 0, 0.415, 0, 0.35, 0.018, 0.29)
    .add(rod, 0xb9c0c3, -0.05, 0.55, 0.02, 0.085, 0.25, 0.085)
    .add(rod, RED, -0.05, 0.7, 0.02, 0.078, 0.06, 0.078)
    .add(rod, BLACK, -0.05, 0.455, 0.02, 0.087, 0.03, 0.087)
    .add(rod, WHITE, 0.09, 0.455, -0.03, 0.07, 0.065, 0.07)
    .add(rod, 0x4a2c18, 0.09, 0.489, -0.03, 0.058, 0.002, 0.058);
  list.mesh(stool);
  return stool;
}
