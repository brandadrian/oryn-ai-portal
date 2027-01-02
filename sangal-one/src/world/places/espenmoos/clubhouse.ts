import { block, heightAt, put, type Ground } from './site';

const AT = { x: 1533.3, z: -1444.6, turn: -1.028 };
const WOOD = 0xa7805a;

type Size = readonly [number, number, number];

/** Place in the frame of the house: along its front and away from it */
const place = (along: number, out: number): [x: number, z: number] => [
  AT.x + along * Math.cos(AT.turn) + out * Math.sin(AT.turn),
  AT.z - along * Math.sin(AT.turn) + out * Math.cos(AT.turn),
];

/** Bench with table before the kiosk */
function drawTable(ground: Ground, along: number): void {
  const { batch } = ground;
  const { turn } = AT;
  const [x, z] = place(along, -5.4);
  batch.box([x, 0.72, z], [1.9, 0.06, 0.7], WOOD, turn);
  for (const offset of [-0.62, 0.62]) {
    const [benchX, benchZ] = place(along, -5.4 + offset);
    batch.box([benchX, 0.44, benchZ], [1.9, 0.05, 0.28], WOOD, turn);
  }
  for (const offset of [-0.7, 0.7]) {
    const [legX, legZ] = place(along + offset, -5.4);
    batch.box([legX, 0.36, legZ], [0.08, 0.7, 1.3], 0x50554f, turn);
  }
  block(ground, x, z, 0.9);
}

/** Changing rooms and kiosk at the east end */
export function drawClubhouse(ground: Ground): void {
  const foot = heightAt(ground, AT.x, AT.z);
  const part = ([along, out, height]: Size, size: Size, color: number, kind = 'part'): void => {
    const [x, z] = place(along, out);
    put(ground, kind, [x, foot + height, z], size, { turn: AT.turn + (out < 0 ? Math.PI : 0), color });
  };
  part([0, 0, 1.5], [17.6, 3.2, 4], 0xd8cfb9);
  part([0, 0, 3.2], [18.6, 0.22, 5.4], 0x6a6a66);
  part([0, 0, 0.15], [17.8, 0.4, 4.2], 0x8f8b82);
  for (const side of [-1, 1]) {
    part([-4.6 * side, -2.02, 1.6], [3.4, 1.3, 0.06], 0x35544a);
    part([-4.6 * side, -2.1, 0.98], [3.6, 0.1, 0.4], WOOD);
    for (const along of [-0.6, 1.6]) part([along * side, -2.04, 1.15], [1, 2.2, 0.08], 0x2f6a4a);
  }
  for (const along of [-6.8, 6.9]) part([along, -2.02, 1.9], [1.5, 0.8, 1], 0xdfe6e8, 'pane');
  for (const along of [-5.5, -2.5, 0.8]) drawTable(ground, along);
}
