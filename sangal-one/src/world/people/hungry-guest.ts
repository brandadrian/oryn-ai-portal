import type { BufferGeometry, Material } from 'three';
import type { PosedFigure } from './figure-builder';
import type { UpperBodyPose } from './figure-kit';
import type { StreetKit } from './pipo';

/** Walti, the round regular at the bratwurst stand: flat cap, braces and a napkin. */
const COLOURS = {
  shirt: 0xa8433a,
  trousers: 0x6b4a32,
  skin: 0xd9a184,
  shoe: 0x4a3020,
  braces: 0x2b2522,
  cap: 0x6f6a5f,
  hair: 0x7a6a55,
  napkin: 0xf6f4ee,
  cheek: 0xcf7b66,
};

const { sin } = Math;

export function createHungryGuest(kit: StreetKit, face: [BufferGeometry, Material]): PosedFigure {
  const { rod, round, cube } = kit.shapes;
  return kit.body({
    coat: COLOURS.shirt,
    pants: COLOURS.trousers,
    skin: COLOURS.skin,
    shoe: COLOURS.shoe,
    wide: 1.36,
    face,
    torso(torso) {
      torso
        .add(round, COLOURS.shirt, 0, 1.06, 0.06, 0.46, 0.44, 0.36)
        .add(rod, COLOURS.braces, 0, 0.88, 0.03, 0.43, 0.05, 0.37)
        .add(cube, COLOURS.napkin, 0, 1.31, 0.225, 0.15, 0.19, 0.012, -0.25);
      for (const side of [-1, 1]) torso.add(cube, COLOURS.braces, side * 0.13, 1.15, 0.22, 0.035, 0.55, 0.02);
    },
    head(head) {
      head
        .add(round, COLOURS.cap, 0, 0.25, 0, 0.245, 0.095, 0.27)
        .add(cube, COLOURS.cap, 0, 0.235, 0.135, 0.15, 0.018, 0.07, 0.15)
        .add(round, COLOURS.hair, 0, 0.15, -0.05, 0.22, 0.17, 0.17)
        .add(round, COLOURS.hair, 0, 0.068, 0.13, 0.11, 0.032, 0.035);
      for (const side of [-1, 1])
        head.add(round, COLOURS.cheek, side * 0.063, 0.095, 0.105, 0.04, 0.03, 0.02);
    },
  });
}

/** He rubs his belly and looks towards the grill. */
export function waitingPose(seconds: number): UpperBodyPose {
  return [
    [-0.35 + 0.08 * sin(seconds * 5), 0.15, -1.35 + 0.15 * sin(seconds * 5), -0.5],
    [-0.1, 0.18, -0.25, 0],
    [-0.04, 0.35 * sin(seconds * 0.4)],
  ];
}
