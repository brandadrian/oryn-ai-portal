import type { BufferGeometry, Material } from 'three';
import type { PosedFigure } from './figure-builder';
import type { StreetKit } from './pipo';

/** The man who asks for a franc, in a green jacket. */
export function createAskingMan(kit: StreetKit, face: [BufferGeometry, Material]): PosedFigure {
  const { rod, round, cube } = kit.shapes;
  return kit.body({
    coat: 0x3d5a4c,
    pants: 0x33415a,
    skin: 0xb37c61,
    shoe: 0x4a3a2e,
    sole: 0x2b2724,
    face,
    torso(torso) {
      torso
        .add(rod, 0xe9e6dd, 0, 1.44, 0.006, 0.16, 0.05, 0.155)
        .add(rod, 0x31493d, 0, 1.415, 0, 0.235, 0.045, 0.2)
        .add(cube, 0x2a3f35, 0, 1.13, 0.17, 0.012, 0.5, 0.018)
        .add(rod, 0x2e4439, 0, 0.855, 0, 0.405, 0.05, 0.315);
      for (const side of [-1, 1])
        torso.add(cube, 0x31493d, side * 0.11, 0.98, 0.142, 0.09, 0.012, 0.02, 0, side * 0.35);
    },
    fore(arm) {
      arm.add(rod, 0x31493d, 0, -0.245, 0, 0.114, 0.035, 0.13);
    },
    head(head) {
      head
        .add(round, 0x31271e, 0, 0.228, -0.005, 0.226, 0.13, 0.247)
        .add(round, 0x31271e, 0, 0.162, -0.052, 0.222, 0.2, 0.175);
    },
  });
}
