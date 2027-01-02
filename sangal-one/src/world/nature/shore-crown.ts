// Crowns of old trees at the water (FR-110): dense down to the ground, or with long hanging twigs
import { Vector3, type BufferGeometry } from 'three';
import type { Random } from '../../shared/random';
import { createGeometry } from '../rendering/meshes';

/** Turn between two leaves that spreads them evenly */
const GOLDEN_ANGLE = 2.39996;
/** Corners of a card with leaves. The leaf material expects six corners for each card */
const CARD = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, -1],
  [1, 1],
  [-1, 1],
] as const;

interface Lists {
  position: number[];
  normal: number[];
  uv: number[];
}

interface Card {
  at: Vector3;
  normal: Vector3;
  /** Direction of the upper edge */
  top: Vector3;
  width: number;
  height: number;
}

function addCard(lists: Lists, { at, normal, top, width, height }: Card): void {
  const right = new Vector3().crossVectors(top, normal).normalize();
  // Lit from above, and darker below, which gives the crown its depth
  const lit = normal.clone();
  lit.y += 0.3 + at.y * 0.35;
  lit.normalize();
  for (const [across, up] of CARD) {
    const corner = at
      .clone()
      .addScaledVector(right, across * width)
      .addScaledVector(top, up * height);
    lists.position.push(corner.x, corner.y, corner.z);
    lists.normal.push(lit.x, lit.y, lit.z);
    lists.uv.push((across + 1) / 2, (up + 1) / 2);
  }
}

/** Half width of a broad crown at a height from -1 to 1: widest below the middle, round at the top */
const widthAt = (up: number): number =>
  up < -0.35 ? 0.72 + 0.28 * ((up + 1) / 0.65) : Math.sqrt(Math.max(0, 1 - ((up + 0.35) / 1.38) ** 2));

/** Leaves of one bough, a flat ball that leans outwards */
function addBough(lists: Lists, middle: Vector3, radius: number, leaves: number, random: Random): void {
  for (let leaf = 0; leaf < leaves; leaf++) {
    const up = 1 - (1.7 * (leaf + 0.5)) / leaves;
    const angle = leaf * GOLDEN_ANGLE + random();
    const around = Math.sqrt(Math.max(0, 1 - up * up));
    const normal = new Vector3(Math.cos(angle) * around, up, Math.sin(angle) * around);
    const at = normal
      .clone()
      .multiplyScalar(radius * (0.7 + random() * 0.4))
      .add(middle);
    const top = new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).cross(normal).normalize();
    normal.multiplyScalar(0.8).add(at).normalize();
    const size = 0.13 + random() * 0.08;
    addCard(lists, { at, normal, top, width: size, height: size });
  }
}

/** Broad crown of many boughs, one metre in radius and height. `density` is about the number of cards. */
export function createFullCrown(random: Random, density: number): BufferGeometry {
  const lists: Lists = { position: [], normal: [], uv: [] };
  const boughs = 24;
  for (let i = 0; i < boughs; i++) {
    const up = -0.88 + (1.68 * (i + 0.5)) / boughs;
    const angle = i * GOLDEN_ANGLE + random() * 0.5;
    const out = widthAt(up) * (0.58 + random() * 0.16);
    const middle = new Vector3(Math.cos(angle) * out, up, Math.sin(angle) * out);
    addBough(lists, middle, 0.27 + random() * 0.12, Math.round(density / boughs), random);
  }
  return createGeometry(lists);
}

/** Boughs above and curtains of twigs that fall to the lower end, as on a willow or an old beech at the water */
export function createHangingCrown(random: Random, density: number): BufferGeometry {
  const lists: Lists = { position: [], normal: [], uv: [] };
  const boughs = 10;
  for (let i = 0; i < boughs; i++) {
    const angle = i * GOLDEN_ANGLE;
    const out = i < 3 ? 0.2 : 0.52;
    const middle = new Vector3(Math.cos(angle) * out, i < 3 ? 0.62 : 0.38, Math.sin(angle) * out);
    addBough(lists, middle, 0.36, Math.round((density * 0.4) / boughs), random);
  }
  const cards = 5;
  const twigs = Math.round((density * 0.6) / cards);
  const down = new Vector3(0, 1, 0);
  for (let twig = 0; twig < twigs; twig++) {
    const angle = twig * GOLDEN_ANGLE + random() * 0.4;
    const out = 0.62 + random() * 0.38;
    const outward = new Vector3(Math.cos(angle), 0, Math.sin(angle));
    const end = -1 + random() * 0.7;
    const start = 0.5 - out * 0.15;
    for (let i = 0; i < cards; i++) {
      const share = (i + 0.5) / cards;
      // The twig bows outwards first and then falls straight
      const reach = out * (0.82 + 0.18 * Math.sqrt(share));
      const at = outward.clone().multiplyScalar(reach);
      at.y = start + (end - start) * share;
      const normal = outward.clone().setY(0.25).normalize();
      addCard(lists, { at, normal, top: down, width: 0.085, height: ((start - end) / cards) * 0.62 });
    }
  }
  return createGeometry(lists);
}
