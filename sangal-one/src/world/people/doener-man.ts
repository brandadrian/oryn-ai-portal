import type { LaughingFace } from './doener-face';
import type { PosedFigure } from './figure-builder';
import type { UpperBodyPose } from './figure-kit';
import type { StreetKit } from './pipo';

/** The cheerful man behind the counter of the Haus des Döners. Invented, see docs/characters.md */
const COLOURS = {
  shirt: 0x1f1f1f,
  trousers: 0x2b2d33,
  apron: 0x8e2f2a,
  strap: 0x6f2421,
  skin: 0xdba888,
  hair: 0x4b3020,
  cap: 0x191919,
  shoe: 0x202020,
  blade: 0xd3d7d9,
  handle: 0x1a1a1a,
};

const { sin } = Math;

export function createDoenerMan(kit: StreetKit, face: LaughingFace): PosedFigure {
  const { round, cube, rod } = kit.shapes;
  return kit.body({
    coat: COLOURS.shirt,
    pants: COLOURS.trousers,
    skin: COLOURS.skin,
    shoe: COLOURS.shoe,
    wide: 1.24,
    face: face.parts,
    torso(torso) {
      torso
        .add(round, COLOURS.shirt, 0, 1.08, 0.03, 0.43, 0.42, 0.32)
        .add(cube, COLOURS.apron, 0, 0.93, 0.185, 0.36, 0.62, 0.02)
        .add(cube, COLOURS.apron, 0, 1.28, 0.17, 0.24, 0.16, 0.02, -0.12)
        .add(rod, COLOURS.strap, 0, 1, 0.025, 0.44, 0.04, 0.335);
      for (const side of [-1, 1])
        torso.bar(COLOURS.strap, [side * 0.1, 1.34, 0.165], [side * 0.1, 1.455, 0.04], 0.025);
    },
    head(head) {
      head
        .add(round, COLOURS.hair, 0, 0.14, -0.035, 0.218, 0.2, 0.19)
        .add(round, COLOURS.cap, 0, 0.225, -0.008, 0.236, 0.17, 0.252)
        .add(cube, COLOURS.cap, 0, 0.215, 0.155, 0.17, 0.014, 0.13, 0.18);
    },
    fore(forearm) {
      // Bare forearms below the short sleeves
      forearm.add(rod, COLOURS.skin, 0, -0.15, 0, 0.126, 0.27, 0.142);
    },
  });
}

/** Long knife for the right hand */
export function addKnife(kit: StreetKit, man: PosedFigure): void {
  const hand = man.arms.find(({ s: side }) => side > 0)?.elbow;
  if (!hand) return;
  kit
    .parts()
    .add(kit.shapes.cube, COLOURS.handle, 0, -0.33, 0.06, 0.025, 0.03, 0.12)
    .add(kit.shapes.cube, COLOURS.blade, 0, -0.33, 0.27, 0.008, 0.035, 0.3)
    .mesh(hand);
}

/** The left arm waves above the head. */
export const greetingPose = (seconds: number): UpperBodyPose => [
  [-2.5, 0.35, -0.55, 0.35 * sin(seconds * 9)],
  [-0.35, 0.15, -0.9, 0],
  [-0.06, 0.06 * sin(seconds * 5)],
];

/** The left hand holds the plate below the meat, the right one cuts from the top down. */
export const cuttingPose = (seconds: number): UpperBodyPose => [
  [-0.75, 0.05, -0.75, 0],
  [-1.25 + 0.3 * sin(seconds * 7), 0.05, -0.5 - 0.15 * sin(seconds * 7), 0],
  [0.1, 0.05 * sin(seconds * 3)],
];

/** The left hand reaches over the counter. */
export const handingPose = (): UpperBodyPose => [
  [-1.35, 0, -0.15, 0],
  [-0.35, 0.15, -0.9, 0],
  [0.05, 0],
];

/** Both hands work on the counter, the head moves a little to the music in it. */
export const workingPose = (seconds: number): UpperBodyPose => [
  [-0.55, 0.1, -0.85, -0.25],
  [-0.6 + 0.07 * sin(seconds * 5), 0.1, -0.85 + 0.16 * sin(seconds * 5), 0.1],
  [0.12 + 0.03 * sin(seconds * 2.4), 0.12 * sin(seconds * 0.7)],
];
