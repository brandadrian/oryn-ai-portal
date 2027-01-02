import { CatmullRomCurve3, TubeGeometry, Vector3, type BufferGeometry, type Material } from 'three';
import type { PartTaker } from './part-collector';
import type { FigureShapes } from './shapes';
import { createHairShell, type HairLook } from './skull';

const GOLD = 0xe0b24c;
const MOUSTACHE_TONES = [0x1d1714, 0x2a211c, 0x362b25];
const MOUSTACHE_STRANDS = 9;
const RIM_POINTS = 24;
/** Below 1 a circle becomes a rounded square. */
const RIM_ROUNDNESS = 0.55;

const HAIR: HairLook = {
  color: 0x2b2320,
  grey: 0x6e6863,
  line: (x, z) => {
    if (z > 0.1) return 0.6 + 0.3 * z - 0.28 * Math.abs(x);
    return z > -0.35 ? 0.02 + (z + 0.1) * 0.5 : -0.42;
  },
  thickness: 0.055,
};

/** Short dark hair with a high forehead, a dense moustache and golden glasses. */
export function addUeliFeatures(head: PartTaker, shapes: FigureShapes, shiny: Material): void {
  const { ball } = shapes;
  head.add(createHairShell(shapes.createFineBall(), HAIR), 0, [0, 0, 0]);
  for (const side of [-1, 1]) addHalfMoustache(head, ball, side);
  for (let i = -3; i <= 3; i++)
    head.add(
      ball,
      0xa55a4c,
      [i * 0.0085, -0.071 + i * i * 0.0011, 0.115 - i * i * 0.0007],
      [0.0125, 0.0075, 0.011],
    );
  head.add(ball, 0xc98371, [0, -0.079, 0.112], [0.036, 0.0095, 0.014]);
  addGlasses(head, shapes, shiny);
}

/** Glasses and moustache for the modelled head, which has hair and a mouth of its own. */
export function addUeliModelFeatures(head: PartTaker, shapes: FigureShapes, shiny: Material): void {
  for (const side of [-1, 1]) addHalfMoustache(head, shapes.ball, side);
  // Closes the gap under the nose
  head.add(shapes.ball, MOUSTACHE_TONES[0] ?? 0, [0, -0.047, 0.128], [0.03, 0.02, 0.024]);
  addGlasses(head, shapes, shiny);
}

function addHalfMoustache(head: PartTaker, ball: BufferGeometry, side: number): void {
  for (let i = 0; i < MOUSTACHE_STRANDS; i++) {
    const out = i / (MOUSTACHE_STRANDS - 1);
    head.add(
      ball,
      MOUSTACHE_TONES[i % 3] ?? 0,
      [side * (0.006 + out * 0.047), -0.045 - out * out * 0.014, 0.127 - out * out * 0.024],
      [0.021, 0.024 * (1 - out * 0.5), 0.021],
      { turn: [0.1, 0, side * (0.3 + out * 0.5)] },
    );
  }
}

/** Rounded rims, temples and two bridges. */
function addGlasses(head: PartTaker, { rod, isFine }: FigureShapes, material: Material): void {
  for (const side of [-1, 1]) {
    head.add(createRim(side, isFine), GOLD, [0, 0, 0], undefined, { material });
    head.add(rod(0.0018, 0.0018, 0.13), GOLD, [side * 0.098, 0.032, 0.062], undefined, {
      turn: [Math.PI / 2 - 0.03, 0, side * 0.3],
      material,
    });
  }
  for (const y of [0.03, 0.022])
    head.add(rod(0.0019, 0.0019, 0.026), GOLD, [0, y, 0.1325], undefined, {
      turn: [0, 0, Math.PI / 2],
      material,
    });
}

const roundOff = (value: number): number => Math.sign(value) * Math.abs(value) ** RIM_ROUNDNESS;

function createRim(side: number, isFine: boolean): BufferGeometry {
  const points = Array.from({ length: RIM_POINTS }, (_, i) => {
    const angle = (i / RIM_POINTS) * Math.PI * 2;
    const x = roundOff(Math.cos(angle));
    const y = roundOff(Math.sin(angle));
    const isLowerOutside = y < 0 && x * side > 0;
    return new Vector3(
      side * 0.0455 + x * 0.0345,
      0.018 + y * (0.0235 - (isLowerOutside ? 0.004 : 0)),
      0.1305 - Math.max(0, x * side) * 0.011,
    );
  });
  return new TubeGeometry(new CatmullRomCurve3(points, true), isFine ? 40 : 24, 0.0021, 5, true);
}
