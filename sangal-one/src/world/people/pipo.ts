import type { BufferGeometry, Group, Material, Mesh } from 'three';
import type { PosedFigure } from './figure-builder';
import type { BodyLook, PartList } from './figure-kit';

/** What figures are built from in the street: the shared shapes and the two builders. */
export interface StreetKit {
  parts: () => PartList;
  body: (look: BodyLook) => PosedFigure;
  shapes: { rod: BufferGeometry; round: BufferGeometry; cube: BufferGeometry };
}

/** Camera and binoculars hang on his chest until he holds them to his eyes. */
export interface PipoFigure {
  figure: PosedFigure;
  strap: Mesh;
  camera: Mesh;
  binoculars: Mesh;
}

type Shapes = StreetKit['shapes'];

export const RED = 0xd3202b;
export const WHITE = 0xf6f4ee;
export const BLACK = 0x1b1d20;

function addJacket(torso: PartList, { rod, cube }: Shapes) {
  torso
    .add(rod, WHITE, 0, 1.16, 0, 0.462, 0.085, 0.35)
    .add(rod, 0xd9dde0, 0, 1.16, 0, 0.466, 0.024, 0.354)
    .add(rod, WHITE, 0, 1.425, 0, 0.2, 0.05, 0.19)
    .add(cube, WHITE, 0, 1.02, 0.168, 0.014, 0.3, 0.02)
    .add(rod, 0x3b4350, 0, 0.86, 0, 0.37, 0.035, 0.285);
}

/** Backpack with straps, lid and bottle. */
function addBackpack(torso: PartList, { rod, round, cube }: Shapes) {
  torso
    .add(round, 0x24506b, 0, 1.17, -0.235, 0.33, 0.46, 0.22)
    .add(round, 0x1b3d53, 0, 1.1, -0.315, 0.25, 0.24, 0.12)
    .add(round, 0x2f6484, 0, 1.36, -0.225, 0.29, 0.12, 0.2)
    .add(rod, 0xd8dcdc, 0.19, 1.07, -0.22, 0.065, 0.2, 0.065);
  for (const side of [-1, 1])
    torso
      .bar(0x1b3d53, [side * 0.12, 1.435, -0.05], [side * 0.125, 1.36, 0.166], 0.045, 0.02, cube)
      .bar(0x1b3d53, [side * 0.125, 1.36, 0.166], [side * 0.15, 1.19, 0.136], 0.045, 0.02, cube)
      .bar(0x1b3d53, [side * 0.15, 1.19, 0.136], [side * 0.215, 1.07, 0.03], 0.045, 0.02, cube);
}

function addHairAndCap(head: PartList, { rod, round, cube }: Shapes) {
  head.add(round, 0x7b5a3c, 0, 0.15, -0.045, 0.222, 0.2, 0.185);
  head
    .add(round, WHITE, 0, 0.222, -0.006, 0.238, 0.165, 0.262)
    .add(rod, RED, 0, 0.19, -0.006, 0.236, 0.03, 0.258)
    .add(round, RED, 0, 0.205, 0.14, 0.205, 0.022, 0.2, 0.12)
    // Small helicopter at the front of the cap
    .add(round, RED, -0.012, 0.248, 0.113, 0.042, 0.028, 0.02, -0.5)
    .add(cube, RED, 0.022, 0.253, 0.1115, 0.042, 0.007, 0.008, -0.5)
    .add(cube, RED, -0.01, 0.27, 0.1005, 0.074, 0.006, 0.008, -0.5)
    .add(round, RED, 0, 0.305, -0.006, 0.025, 0.015, 0.025);
}

function addNoseAndSunglasses(head: PartList, { round, cube }: Shapes) {
  head.add(round, 0xe3a683, 0, 0.1, 0.142, 0.042, 0.055, 0.05);
  for (const side of [-1, 1])
    head
      .add(round, 0x10151a, side * 0.049, 0.147, 0.126, 0.088, 0.058, 0.034)
      .add(round, 0x3d5a70, side * 0.056, 0.157, 0.1405, 0.03, 0.014, 0.008)
      .add(cube, 0x10151a, side * 0.1, 0.152, 0.055, 0.01, 0.014, 0.15);
  head.add(cube, 0x10151a, 0, 0.156, 0.14, 0.03, 0.01, 0.012);
}

function createStrap({ parts, shapes: { cube } }: StreetKit, parent: Group): Mesh {
  const strap = parts();
  for (const side of [-1, 1])
    strap
      .bar(BLACK, [side * 0.085, 1.44, 0.05], [side * 0.1, 1.33, 0.18], 0.022, 0.008, cube)
      .bar(BLACK, [side * 0.1, 1.33, 0.18], [side * 0.065, 1.02, 0.2], 0.022, 0.008, cube);

  return strap.mesh(parent);
}

/** A camera with a long bright lens. It points along +z. */
function createCamera({ parts, shapes: { rod, cube } }: StreetKit, parent: Group): Mesh {
  return parts()
    .add(cube, BLACK, 0, 0, 0, 0.15, 0.095, 0.06)
    .add(cube, BLACK, 0, 0.06, 0, 0.06, 0.035, 0.055)
    .add(cube, 0x2b2e32, -0.06, -0.005, 0.035, 0.03, 0.085, 0.03)
    .add(rod, BLACK, 0, 0, 0.06, 0.072, 0.07, 0.072, Math.PI / 2)
    .add(rod, 0xe9e6dc, 0, 0, 0.14, 0.08, 0.1, 0.08, Math.PI / 2)
    .add(rod, RED, 0, 0, 0.19, 0.083, 0.008, 0.083, Math.PI / 2)
    .add(rod, 0xe9e6dc, 0, 0, 0.225, 0.092, 0.07, 0.092, Math.PI / 2)
    .add(rod, BLACK, 0, 0, 0.295, 0.104, 0.075, 0.104, Math.PI / 2)
    .add(rod, 0x31485e, 0, 0, 0.3335, 0.08, 0.003, 0.08, Math.PI / 2)
    .mesh(parent);
}

function createBinoculars({ parts, shapes: { rod, cube } }: StreetKit, parent: Group): Mesh {
  const glass = parts();
  for (const side of [-1, 1])
    glass
      .add(rod, BLACK, side * 0.036, 0, 0, 0.052, 0.11, 0.052, Math.PI / 2)
      .add(rod, 0x2d3033, side * 0.04, 0, 0.07, 0.066, 0.04, 0.066, Math.PI / 2)
      .add(rod, 0x31485e, side * 0.04, 0, 0.0905, 0.05, 0.002, 0.05, Math.PI / 2);
  return glass.add(cube, BLACK, 0, 0.006, 0.01, 0.04, 0.025, 0.05).mesh(parent);
}

export function createPipo(kit: StreetKit, face: [BufferGeometry, Material]): PipoFigure {
  const { shapes } = kit;
  const { rod } = shapes;
  const figure = kit.body({
    coat: RED,
    pants: 0x2c3a4e,
    skin: 0xe0a985,
    shoe: 0x6a4a32,
    wide: 1.18,
    face,
    torso(torso) {
      addJacket(torso, shapes);
      addBackpack(torso, shapes);
    },
    arm(arm) {
      arm.add(rod, WHITE, 0, -0.17, 0, 0.126, 0.05, 0.158);
    },
    fore(arm) {
      arm.add(rod, BLACK, 0, -0.245, 0, 0.114, 0.03, 0.13);
    },
    head(head) {
      addHairAndCap(head, shapes);
      addNoseAndSunglasses(head, shapes);
    },
  });
  const strap = createStrap(kit, figure.group);
  const camera = createCamera(kit, figure.group);
  return { figure, strap, camera, binoculars: createBinoculars(kit, figure.group) };
}
