import { TorusGeometry } from 'three';
import { createRandom } from '../../../shared/random';
import type { PartTaker } from './part-collector';
import type { FigureShapes } from './shapes';
import { createHairShell, type HairLook } from './skull';

/** Start of the curls, another value moves every lock. */
const CURL_SEED = 7;
const CURL_TONES = [0x2f2e30, 0x3c3b3d, 0x4b4a4c, 0x5d5c5e, 0x737274];
const TEMPLE_TONES = [0x8d8c8e, 0x777678, 0xa3a2a4];
/** Turn between two neighbours of a spiral that covers a ball evenly. */
const GOLDEN_ANGLE = 2.39996;
/** Height of the lowest curls over the forehead of the modelled head, and the angle from its face to the ears. */
const MODEL_FRINGE = 0.33;
const MODEL_EARS = 1.45;

const HAIR: HairLook = {
  color: 0x343335,
  grey: 0x6b6a6c,
  line: (x, z) => {
    if (z > 0.1) return 0.5 + 0.2 * z - 0.12 * Math.abs(x);
    return z > -0.3 ? -0.05 : -0.5;
  },
  thickness: 0.1,
};

/** A wide, slightly crooked mouth with a toothpick, folds beside the nose and grey curls. */
export function addSabaFeatures(head: PartTaker, shapes: FigureShapes): void {
  const { ball, rod } = shapes;
  for (let i = -4; i <= 4; i++)
    head.add(
      ball,
      0x8a4a40,
      [i * 0.0092 + 0.004, -0.068 + i * i * 0.00075 + i * 0.0006, 0.117 - i * i * 0.0008],
      [0.0125, 0.0075, 0.012],
    );
  head.add(ball, 0xbe7767, [0.003, -0.0735, 0.115], [0.042, 0.011, 0.016]);
  head.add(rod(0.0016, 0.0011, 0.085), 0xe9d3a0, [-0.05, -0.066, 0.142], undefined, {
    turn: [1.25, 0, 0.72],
  });
  for (const side of [-1, 1])
    head.add(ball, 0xbd8463, [side * 0.041, -0.046, 0.109], [0.007, 0.042, 0.012], {
      turn: [0.1, 0, side * 0.42],
    });
  head.add(createHairShell(shapes.createFineBall(), HAIR), 0, [0, 0, 0]);
  addCurls(head, shapes.isFine, { isBare, width: 0.142 });
}

/** Curls and a toothpick for the modelled head, which has short hair and a mouth of its own. */
export function addSabaModelFeatures(head: PartTaker, shapes: FigureShapes): void {
  addCurls(head, shapes.isFine, { isBare: isBareOnModel, width: 0.13 });
  head.add(shapes.rod(0.0028, 0.0018, 0.095), 0xf0dcae, [-0.05, -0.068, 0.165], undefined, {
    turn: [1.25, 0, 0.72],
  });
}

/** Face and neck stay free. */
const isBare = (x: number, y: number, z: number): boolean =>
  (z > 0.16 && y < 0.36 + z * 0.1) || (y < -0.3 && z > -0.25) || (Math.abs(x) > 0.75 && y < -0.1 && z > -0.2);

/** The same for the modelled head. The curls begin at the edge of its painted hair and cover it. */
const isBareOnModel = (x: number, y: number, z: number): boolean => {
  const angle = Math.atan2(Math.abs(x), z);
  if (angle > MODEL_EARS) return isBare(x, y, z);
  const towardsEar = Math.max(0, (angle - 0.6) / (MODEL_EARS - 0.6));
  return y < MODEL_FRINGE - 0.42 * towardsEar;
};

interface CurlArea {
  isBare: (x: number, y: number, z: number) => boolean;
  /** Half the width of the hair. */
  width: number;
}

/** Many small rings all around the head, brighter at the temples. */
function addCurls(head: PartTaker, isFine: boolean, area: CurlArea): void {
  const random = createRandom(CURL_SEED);
  const curl = new TorusGeometry(0.0088, 0.0056, isFine ? 5 : 3, isFine ? 8 : 5);
  const count = isFine ? 900 : 330;
  for (let i = 0; i < count; i++) {
    const y = 1 - ((i + 0.5) / count) * 1.62;
    const angle = i * GOLDEN_ANGLE;
    const radius = Math.sqrt(Math.max(0, 1 - y * y));
    const x = Math.sin(angle) * radius;
    const z = Math.cos(angle) * radius;
    if (area.isBare(x, y, z)) continue;
    const away = 1.02 + random() * 0.12;
    const isTemple = Math.abs(x) > 0.72 && y < 0.35;
    const tone = isTemple ? TEMPLE_TONES[i % 3] : CURL_TONES[Math.floor(random() * CURL_TONES.length)];
    head.add(
      curl,
      tone ?? 0,
      [x * area.width * away, 0.054 + y * 0.137 * away, -0.026 + z * 0.139 * away],
      [1.1 + random() * 0.5, 1.1 + random() * 0.5, 1.3],
      { turn: [random() * 3, random() * 3, random() * 3] },
    );
  }
}
