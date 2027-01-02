import { LatheGeometry, Vector2 } from 'three';
import { BodyCollector } from '../../../building-kit/body-collector';
import { addStoneFigure } from '../../../building-kit/stone-figure';
import { createRandomFor } from '../../../../shared/random';
import type { PlaceOnGround } from '../../../../content/schemas/old-town-landmarks';
import type { EastSite } from '../east-tools';
import { sized } from './body-pose';
import { withinTurnedOut } from './collector-turns';

// Pink granite, bronze by August Bösch, on top the woman who gives water
const GRANITE = 0x9c7668;
const LIGHT_GRANITE = 0xae9184;
const BRONZE = 0x3f7462;
const DARK_BRONZE = 0x356355;
const WATER = 0xcfe0e4;
const PLANTS = [0x4d6b33, 0x66803c, 0x5a5f36, 0xa8a04e];
const OBSTACLE_M = 5.3;

/** Radius of the basin with three bulges */
const bulging =
  (radius: number, depth = 0.42) =>
  (angle: number): number =>
    radius +
    depth * Math.cos(3 * (angle - Math.PI / 2)) +
    depth * 0.35 * Math.abs(Math.cos(1.5 * (angle - Math.PI / 2)));

function addBasin(bodies: BodyCollector): void {
  bodies
    .ring(
      () => 6.75,
      () => 6.45,
      [-0.5, 0.72],
      0xaaa59a,
    )
    .ring(() => 6.45, bulging(4.75), [-0.05, 0.22], 0x5f6a3f);
  bodies
    .ring(bulging(5.05), bulging(4.2), [0, 0.3], GRANITE)
    .ring(bulging(4.85), bulging(4.35), [0.3, 0.5], LIGHT_GRANITE)
    .ring(bulging(5.05), bulging(4.28), [0.8, 0.18], GRANITE)
    .ring(bulging(4.4), null, [0.3, 0.38], 0x54777c);
  for (let i = 0; i < 46; i++) {
    const angle = (i * Math.PI * 2) / 46;
    const radius = 5.75 + createRandomFor(i + 40)() * 0.35;
    bodies.add('ball', PLANTS[i % 4] ?? GRANITE, [radius * Math.cos(angle), 0.3, radius * Math.sin(angle)], {
      size: [0.42 + createRandomFor(i)() * 0.25, 0.3, 0.42],
    });
  }
}

/** Figure with the body of a fish, head and arm towards the water */
function addWaterCreature(bodies: BodyCollector): void {
  bodies
    .add('cube', GRANITE, [0, 0.85, -0.25], sized(1.35, 1.1, 1.5))
    .add('cube', LIGHT_GRANITE, [0, 1.5, -0.25], sized(1.55, 0.22, 1.7))
    .add('cube', GRANITE, [0, 0.45, -0.25], sized(1.6, 0.4, 1.75));
  bodies
    .add('ball', DARK_BRONZE, [0, 1.78, -0.2], sized(1.25, 0.45, 1.1))
    .limb([-0.1, 1.8, -0.3], [0.05, 2.55, -0.05], 0.25, BRONZE, 0.2)
    .add('ball', BRONZE, [0.05, 2.55, -0.02], sized(0.58, 0.34, 0.34))
    .add('ball', BRONZE, [0.08, 2.92, 0.06], sized(0.25, 0.3, 0.27))
    .add('ball', DARK_BRONZE, [0.06, 2.98, -0.02], sized(0.31, 0.27, 0.3));
  bodies
    .limb([-0.18, 2.55, 0], [-0.42, 2.2, 0.28], 0.08, BRONZE, 0.06)
    .limb([-0.42, 2.2, 0.28], [-0.3, 2, 0.55], 0.06, BRONZE, 0.05)
    .limb([0.3, 2.52, 0], [0.5, 2.15, 0.2], 0.08, BRONZE, 0.06)
    .limb([0.5, 2.15, 0.2], [0.42, 1.85, 0.5], 0.06, BRONZE, 0.05);
  bodies
    .limb([-0.15, 1.85, -0.2], [-0.55, 1.95, 0.35], 0.2, BRONZE, 0.13)
    .limb([-0.55, 1.95, 0.35], [-0.7, 1.6, 0.62], 0.13, DARK_BRONZE, 0.08)
    .limb([0.1, 1.85, -0.2], [0.62, 1.9, 0.2], 0.2, BRONZE, 0.12)
    .limb([0.62, 1.9, 0.2], [0.78, 1.5, 0.45], 0.12, DARK_BRONZE, 0.06)
    .add('ball', DARK_BRONZE, [-0.74, 1.45, 0.7], sized(0.42, 0.1, 0.3, 0.6))
    .add('ball', DARK_BRONZE, [0.84, 1.38, 0.5], sized(0.42, 0.1, 0.3, -0.5));
  bodies.add('ball', DARK_BRONZE, [0, 1.8, 0.5], sized(0.5, 0.36, 0.55));
  bodies.limb([0, 1.75, 0.72], [0, 0.72, 1.25], 0.022, WATER, 0.03);
}

// prettier-ignore
const SHELL: readonly (readonly [number, number])[] = [
  [0.3, 2.55], [1, 2.62], [1.55, 2.8], [1.85, 2.98], [1.9, 3.06], [1.78, 3.06], [1.4, 2.95], [0, 2.93],
];

/** Shell with six waves along its edge */
function createShell(): LatheGeometry {
  const shell = new LatheGeometry(
    SHELL.map(([radius, height]) => new Vector2(radius, height)),
    60,
  );
  const corners = shell.attributes.position;
  if (!corners) return shell;
  for (let i = 0; i < corners.count; i++) {
    const [x, z] = [corners.getX(i), corners.getZ(i)];
    const widening = 1 + 0.055 * Math.abs(Math.cos(6 * Math.atan2(z, x))) * (Math.hypot(x, z) > 1 ? 1 : 0);
    corners.setX(i, x * widening);
    corners.setZ(i, z * widening);
  }
  shell.computeVertexNormals();
  return shell;
}

function addShellAndRock(bodies: BodyCollector): void {
  bodies.add(createShell(), LIGHT_GRANITE, [0, 0, 0]);
  for (let i = 0; i < 9; i++) {
    const angle = (i * Math.PI * 2) / 9;
    bodies.limb(
      [1.9 * Math.cos(angle), 3, 1.9 * Math.sin(angle)],
      [2 * Math.cos(angle), 0.72, 2 * Math.sin(angle)],
      0.014,
      WATER,
      0.022,
    );
  }
  // prettier-ignore
  bodies
    .lathe([[0.95, 2.95], [0.95, 3.1], [0.85, 3.2], [0.9, 3.4]], 4, BRONZE, [0, 0, 0], sized(1, 1, 1, Math.PI / 4))
    .lathe([[1.02, 3.4], [0.98, 3.55], [0.8, 3.7], [0.74, 4.5], [0.95, 4.62], [1, 4.78], [0.1, 4.8]], 4, GRANITE, [0, 0, 0], sized(1, 1, 1, Math.PI / 4));
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    bodies
      .add(
        'ball',
        BRONZE,
        [0.6 * Math.sin(angle), 4.08, 0.6 * Math.cos(angle)],
        sized(0.55, 0.72, 0.16, angle),
      )
      .add(
        'ball',
        DARK_BRONZE,
        [0.68 * Math.sin(angle), 4.1, 0.68 * Math.cos(angle)],
        sized(0.3, 0.4, 0.14, angle),
      );
  }
}

/** Children and sea animals around the rock, on top the nymph: right arm to the head, left one stretched out */
function addNymph(bodies: BodyCollector): void {
  // prettier-ignore
  bodies.lathe([[0.85, 4.78], [0.72, 5.1], [0.5, 5.5], [0.36, 5.75], [0.05, 5.8]], 9, DARK_BRONZE);
  for (let i = 0; i < 5; i++) {
    const angle = i * Math.PI * 0.4 + 0.3;
    const [cosine, sine] = [Math.cos(angle), Math.sin(angle)];
    bodies
      .add('ball', BRONZE, [0.68 * cosine, 5.02, 0.68 * sine], sized(0.44, 0.5, 0.44))
      .add('ball', BRONZE, [0.72 * cosine, 5.36, 0.72 * sine], sized(0.25, 0.28, 0.25))
      .limb(
        [0.66 * cosine, 5.15, 0.66 * sine],
        [0.5 * Math.cos(angle + 0.7), 5.62, 0.5 * Math.sin(angle + 0.7)],
        0.07,
        BRONZE,
        0.05,
      )
      .limb(
        [0.75 * cosine, 4.9, 0.75 * sine],
        [1.02 * Math.cos(angle + 0.3), 4.72, 1.02 * Math.sin(angle + 0.3)],
        0.11,
        DARK_BRONZE,
        0.07,
      );
  }
  addStoneFigure(bodies, [0, 5.68, 0], {
    height: 2.05,
    color: BRONZE,
    hasRobe: false,
    hands: [
      [-0.13, 0.95, 0.05],
      [0.42, 0.68, 0.1],
    ],
  });
  bodies
    .limb([0.1, 5.7, 0.1], [0.3, 6.5, -0.1], 0.13, DARK_BRONZE, 0.05)
    .limb([0.3, 6.5, -0.1], [0.75, 7.02, 0.15], 0.06, DARK_BRONZE, 0.03)
    .add('ball', DARK_BRONZE, [0, 7.6, -0.06], sized(0.27, 0.27, 0.27));
}

/** Broderbrunnen at the west end of the Multergasse. */
export function drawBroderFountain({ tools }: EastSite, { x, z, turn }: PlaceOnGround): void {
  const bodies = new BodyCollector(tools.bodies, [x, tools.groundAt(x, z), z], turn);
  addBasin(bodies);
  // prettier-ignore
  bodies.lathe([[1.5, 0.3], [1.5, 0.8], [1.15, 1], [0.95, 1.3], [0.9, 2.1], [1.15, 2.4], [1.35, 2.6]], 24, GRANITE);
  for (let i = 0; i < 3; i++) {
    const angle = Math.PI / 2 + Math.PI / 3 + (i * Math.PI * 2) / 3;
    withinTurnedOut(bodies, Math.PI / 2 - angle, 2.15, () => {
      addWaterCreature(bodies);
    });
  }
  addShellAndRock(bodies);
  addNymph(bodies);
  bodies.addTo(tools.scene, tools.kit.materials.painted);
  tools.addObstacle({ x, z }, OBSTACLE_M);
}
