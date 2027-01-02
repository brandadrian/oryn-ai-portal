import type { Figure, FigureKit } from './figure-kit';

const WHITE = 0xf6f4ee;
const NAVY = 0x1d2b45;
const SHIRT_BLUE = 0xbcd3e6;
const BUTCHER_RED = 0xb3202a;
const DARK = 0x15181b;

/** Quilted vest, slick hair, sunglasses and the phone always at hand. */
export function createSalesGuy(kit: FigureKit): Figure {
  const { ball, rod, cube } = kit.shapes;
  const figure = kit.body({
    coat: SHIRT_BLUE,
    pants: 0xc9b48c,
    skin: 0xdba886,
    shoe: 0xf1efe9,
    sole: 0xffffff,
    face: kit.face,
    torso(torso) {
      for (let row = 0; row < 7; row++) {
        torso.add(rod, row % 2 ? NAVY : 0x24365a, 0, 0.95 + row * 0.062, 0, 0.5, 0.066, 0.378);
      }
      torso.add(rod, NAVY, 0, 1.4, 0, 0.3, 0.07, 0.25);
      torso.add(cube, SHIRT_BLUE, 0, 1.18, 0.186, 0.08, 0.46, 0.016);
    },
    fore(forearm) {
      forearm.add(rod, 0xdba886, 0, -0.18, 0, 0.1, 0.16, 0.112);
    },
    head(head) {
      head.add(ball, 0x3a2618, 0, 0.205, -0.02, 0.222, 0.155, 0.25);
      head.add(ball, 0x3a2618, 0, 0.13, -0.06, 0.216, 0.2, 0.17);
      for (let strand = -3; strand <= 3; strand++) {
        head.add(ball, 0x5b3d28, strand * 0.026, 0.272, -0.01, 0.014, 0.018, 0.19);
      }
      for (const side of [-1, 1]) {
        head.add(ball, DARK, side * 0.048, 0.147, 0.123, 0.086, 0.054, 0.03);
        head.add(cube, DARK, side * 0.1, 0.152, 0.055, 0.01, 0.014, 0.15);
      }
      head.add(cube, DARK, 0, 0.156, 0.138, 0.03, 0.01, 0.012);
    },
  });
  const phoneHand = figure.arms[1];
  if (phoneHand) {
    kit.parts().add(cube, DARK, 0, -0.34, 0.06, 0.075, 0.15, 0.014, 0.5).mesh(phoneHand.elbow);
  }
  return figure;
}

/** White coat, red apron and cap, with the bratwurst on a paper plate. */
export function createButcher(kit: FigureKit): Figure {
  const { ball, rod, cube } = kit.shapes;
  const figure = kit.body({
    coat: 0xf4f2ec,
    pants: 0x2e3440,
    skin: 0xd9a184,
    shoe: 0x26231f,
    wide: 1.24,
    face: kit.face,
    torso(torso) {
      torso.add(cube, BUTCHER_RED, 0, 1.02, 0.178, 0.32, 0.62, 0.016);
      torso.add(rod, BUTCHER_RED, 0, 0.98, 0, 0.5, 0.035, 0.37);
    },
    head(head) {
      head.add(ball, 0x4a3528, 0, 0.2, -0.02, 0.222, 0.13, 0.235);
      head.add(rod, BUTCHER_RED, 0, 0.262, 0, 0.215, 0.07, 0.24);
      head.add(ball, 0x4a3528, 0, 0.075, 0.13, 0.085, 0.022, 0.03);
    },
  });
  const plateHand = figure.arms[1];
  if (plateHand) {
    kit
      .parts()
      .add(rod, WHITE, 0, -0.37, 0.07, 0.2, 0.012, 0.2, 1.5)
      .add(ball, 0xb5733c, 0, -0.37, 0.095, 0.17, 0.042, 0.042, 0, 0, 0.3)
      .mesh(plateHand.elbow);
  }
  return figure;
}
