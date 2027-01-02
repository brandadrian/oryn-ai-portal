import type { BodyLook, Figure, FigureKit } from '../people/figure-kit';

const GREEN = 0x16803f;
const DARK_GREEN = 0x0e5a2c;
const WHITE = 0xf5f6f2;
const DARK = 0x1a1d1c;

interface Kit {
  shirt: number;
  stripe: number;
  shorts: number;
  socks: number;
  skin: number;
  hair: number;
}

/** Bare knees and long socks over the trousers of the building kit. */
function addSocks(kit: FigureKit, figure: Figure, { socks, skin, stripe }: Kit): void {
  const { ball, rod } = kit.shapes;
  for (const { knee } of figure.legs) {
    kit
      .parts()
      .add(ball, skin, 0, 0.01, 0, 0.17, 0.2, 0.178)
      .add(rod, skin, 0, 0.055, 0, 0.166, 0.07, 0.182)
      .add(rod, socks, 0, -0.21, 0, 0.17, 0.3, 0.18)
      .add(rod, stripe, 0, -0.085, 0, 0.176, 0.045, 0.186)
      .mesh(knee);
  }
}

function footballer(kit: FigureKit, colors: Kit, more: Partial<BodyLook>): Figure {
  const { ball, rod, cube } = kit.shapes;
  const figure = kit.body({
    coat: colors.shirt,
    pants: colors.shorts,
    skin: colors.skin,
    shoe: DARK,
    sole: WHITE,
    face: kit.face,
    torso(torso) {
      for (const side of [-1, 1]) {
        torso.add(cube, colors.stripe, side * 0.1, 1.15, 0.158, 0.055, 0.4, 0.012);
      }
      torso.add(rod, colors.stripe, 0, 1.415, 0, 0.17, 0.03, 0.17);
    },
    head(head) {
      head.add(ball, colors.hair, 0, 0.222, -0.008, 0.22, 0.122, 0.242);
      head.add(ball, colors.hair, 0, 0.155, -0.055, 0.216, 0.19, 0.165);
    },
    ...more,
  });
  addSocks(kit, figure, colors);
  return figure;
}

/** Green shirt, white shorts, short sleeves. */
export function createPasserFigure(kit: FigureKit): Figure {
  const { rod } = kit.shapes;
  const colors = {
    shirt: GREEN,
    stripe: WHITE,
    shorts: WHITE,
    socks: GREEN,
    skin: 0xd6a582,
    hair: 0x33241a,
  };
  return footballer(kit, colors, {
    fore(forearm) {
      forearm.add(rod, colors.skin, 0, -0.13, 0, 0.122, 0.3, 0.138);
    },
  });
}

/** White goalkeeper's shirt with long sleeves, green shorts and big gloves. */
export function createKeeperFigure(kit: FigureKit): Figure {
  const { ball, rod } = kit.shapes;
  const colors = {
    shirt: WHITE,
    stripe: GREEN,
    shorts: DARK_GREEN,
    socks: WHITE,
    skin: 0xdcae8c,
    hair: 0x5a4430,
  };
  return footballer(kit, colors, {
    fore(forearm) {
      forearm
        .add(rod, GREEN, 0, -0.255, 0, 0.125, 0.05, 0.138)
        .add(ball, GREEN, 0, -0.335, 0.012, 0.135, 0.19, 0.12)
        .add(ball, WHITE, 0, -0.34, 0.035, 0.1, 0.15, 0.1);
    },
  });
}
