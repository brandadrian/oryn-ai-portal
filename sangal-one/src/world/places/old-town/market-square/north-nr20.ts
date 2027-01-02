import { CircleGeometry } from 'three';
import { addMesh } from '../../../rendering/meshes';
import { drawNarrowArch } from './north-arches';
import { finishFront } from './front-finish';
import { PhotoFront } from './photo-front';
import { ARIAL, type PhotoKit } from './photo-kit';
import { drawAwning, drawGable } from './photo-trim';
import { drawRailing, drawWindows } from './photo-windows';

const STONE = 0x9fa39c;

function drawUpperFloors(front: PhotoFront): void {
  const { wallOf } = front.kit.site.city;
  for (const column of [1080, 1158]) drawNarrowArch(front, column, [150, 200], { half: 0.55, color: STONE });
  for (const column of [1078, 1120, 1167])
    drawNarrowArch(front, column, [418, 474], { half: 0.5, color: STONE });
  drawWindows(front, [[1080, 1158], 30], [235, 280], STONE, { hood: 1 });
  drawWindows(front, [[1080, 1158], 32], [325, 380], STONE);
  for (const column of [1080, 1158])
    drawGable(front, [column - 28, column + 28], [288, 312], [STONE, wallOf('311073801:-149')], 0.12);
  drawRailing(front, [1033, 1202], [355, 385]);
  front.band([204, 210], 0.14, STONE);
  front.band([405, 410], 0.1, STONE);
  front.band([112, 128], 0.7, STONE);
  front.band([485, 492], 0.16, STONE);
  for (let i = 0; i < 9; i++)
    front.part([(i / 8 - 0.5) * front.length * 0.95, front.up(135), 0.25], [0.16, 0.3, 0.5], STONE);
}

function drawShopsAndRoof(front: PhotoFront): void {
  front.box([1046, 1232], [538, 598], 0.07, 0xd9cbb8);
  for (const [left, right] of [
    [1052, 1090],
    [1100, 1155],
    [1168, 1226],
  ] as const)
    front.shop([left, right], [545, 592], 4, { color: 0x8b8578 });
  drawAwning(front, [1050, 1230], [500, 534], 1.3, ['#e7e0d3', '#e7e0d3']);
  front.sign({ text: 'FRISCHKNECHT', color: '#2b3236', font: ARIAL }, [1139, 480], 0.75, 0.2);
  front.box([1095, 1145], [30, 110], -0.05, 0xe9e7df, -2);
  drawWindows(front, [[1119], 24], [68, 104], STONE, { out: 0 });
  drawGable(front, [1090, 1150], [16, 36], [STONE, front.kit.site.tools.kit.materials.whiteWall], 0.05);
}

/** Clock above the passage to the Engelgasse */
function drawStreetClock(front: PhotoFront): void {
  const { site } = front.kit;
  const { length } = front;
  const [x, , z] = front.at(-length / 2 - 0.9, 0, 0.2);
  const y = front.at(0, 4.35)[1];
  for (const side of [0, Math.PI]) {
    const turn = front.face.turn + side;
    const mesh = addMesh(site.scene, new CircleGeometry(0.42, 28), site.city.clock, [
      x + 0.09 * Math.sin(turn),
      y,
      z + 0.09 * Math.cos(turn),
    ]);
    mesh.rotation.y = turn;
  }
  front.lump(site.bodies.cylinder, [-length / 2 - 0.9, 4.35, 0.2], [0.94, 0.14, 0.94], 0x2c3034, [
    0,
    Math.PI / 2,
  ]);
  front.part([-length / 2 - 0.45, 4.35, 0.2], [0.6, 0.06, 0.06], 0x2c3034);
}

/** Nr. 20: narrow corner house with a balcony, Frischknecht */
export function drawNr20(kit: PhotoKit): void {
  const front = new PhotoFront(kit, {
    look: 'nr20',
    line: [-150.5, -178.1, -144.6, -181.1],
    base: -0.5,
    eave: 16.6,
    photo: [1046, 1232, 598, 112],
  });
  drawUpperFloors(front);
  drawShopsAndRoof(front);
  drawStreetClock(front);
  finishFront(front);
}
