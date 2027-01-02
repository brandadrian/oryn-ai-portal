import { CircleGeometry, ExtrudeGeometry, Shape, type Material, type Object3D } from 'three';
import type { CentreContent } from '../../../content/schemas/centre';
import { BodyCollector } from '../../building-kit/body-collector';
import type { CityBatch } from '../../building-kit/city-batch';
import type { PlaceTools } from '../../building-kit/place-tools';
import { WallFrame, colorNumber } from '../../building-kit/wall-frame';
import { bodyShapes } from '../body-shapes';
import { readWallLine } from '../measured-tile';

type Hotel = CentreContent['hotel'];
export interface HotelLetters {
  name: Material;
  gable: Material;
}

const WHITE = 0xf3f2ee;
/** Middle of the round window in the gable, along the front */
const GABLE_M = -6.9;
const RIDGE_Y = 32.8 - 12.5;
const EAVE_Y = 28.9 - 12.5;
const CANOPY_TOP_Y = 4.1;
const FLOOR_M = 3.28;

function drawCanopy(body: BodyCollector): void {
  const roof = new Shape();
  roof.moveTo(-13.5, 0);
  roof.lineTo(-13.5, -2.5);
  roof.bezierCurveTo(-9, -6.5, 6, -7.5, 13.5, -3);
  roof.lineTo(13.5, 0);
  body.add(
    new ExtrudeGeometry(roof, { depth: 0.4, bevelEnabled: false }).rotateX(-Math.PI / 2),
    0x66716c,
    [0, 4.2, 0],
  );
  const ceiling = new Shape();
  ceiling.moveTo(-13.2, 0);
  ceiling.lineTo(-13.2, -2.3);
  ceiling.bezierCurveTo(-9, -6.2, 6, -7.2, 13.2, -2.8);
  ceiling.lineTo(13.2, 0);
  body.add(
    new ExtrudeGeometry(ceiling, { depth: 0.1, bevelEnabled: false }).rotateX(-Math.PI / 2),
    0xf0efea,
    [0, 4.08, 0],
  );
}

function drawSupports(
  tools: PlaceTools,
  front: WallFrame,
  body: BodyCollector,
  supports: Hotel['supports'],
): void {
  for (const [along, out] of supports) {
    const [x, , z] = front.at(along, 0, out);
    const foot = tools.groundAt(x, z) - front.base;
    body.add('post', WHITE, [along, (foot + CANOPY_TOP_Y) / 2, out], {
      size: [0.34, CANOPY_TOP_Y - foot, 0.34],
    });
    tools.addObstacle({ x, z }, 0.3);
  }
  body.add('cube', 0x8a8d8a, [-0.5, 2, 0.1], { size: [6, 3.4, 0.16] });
  for (let i = 0; i < 5; i++) body.add('cube', 0x4d575c, [-2.9 + i * 1.2, 2, 0.2], { size: [1, 3.1, 0.06] });
}

/** Cornice of the roof, edge of the gable and the half round window in it */
function drawGable(body: BodyCollector): void {
  for (const side of [-1, 1])
    body.add('cube', WHITE, [GABLE_M + side * 3.6, (RIDGE_Y + EAVE_Y) / 2 + 0.1, 0.45], {
      size: [8.5, 0.4, 0.8],
      roll: -side * 0.51,
    });
  body.add('cube', WHITE, [0, EAVE_Y, 0.35], { size: [28.4, 0.45, 0.7] });
  body
    .add(new CircleGeometry(1.7, 20, 0, Math.PI), WHITE, [GABLE_M, EAVE_Y + 0.75, 0.3])
    .add(new CircleGeometry(1.42, 20, 0, Math.PI), 0x66747c, [GABLE_M, EAVE_Y + 0.85, 0.34]);
  for (let i = 1; i < 6; i++) {
    const angle = (i * Math.PI) / 6;
    body.limb(
      [GABLE_M, EAVE_Y + 0.85, 0.37],
      [GABLE_M + 1.42 * Math.cos(angle), EAVE_Y + 0.85 + 1.42 * Math.sin(angle), 0.37],
      0.035,
      WHITE,
    );
  }
}

/** Flags on the canopy */
function drawFlags(body: BodyCollector, flags: Hotel['flags']): void {
  flags.forEach((flag, i) => {
    const along = 9 + i * 1.3;
    body
      .limb([along, 4.5, 3], [along, 8.2, 3.4], 0.03, 0xd9dadb)
      .add('cube', colorNumber(flag), [along + 0.35, 7.3, 3.35], { size: [0.7, 1.3, 0.03] });
  });
}

/** Red geraniums on the window sills of the left part */
function drawGeraniums(front: WallFrame, geraniums: Hotel['geraniums']): void {
  const colors = geraniums.map(colorNumber);
  for (let i = 0; i < 8; i++)
    for (let j = 1; j < 5; j++) {
      const along = ((i + 0.5) * front.length) / 8 - front.length / 2;
      if (along < 2)
        front.part('part', [along, 2.45 + j * FLOOR_M - 0.72, 0.34], [1.15, 0.17, 0.24], colors[(i + j) % 3]);
    }
}

/** Hotel Einstein: canopy on white supports, half round window in the gable, red geraniums */
export function drawHotelEinstein(
  tools: PlaceTools,
  batch: CityBatch,
  group: Object3D,
  { hotel, letters }: { hotel: Hotel; letters: HotelLetters },
): void {
  const front = new WallFrame(batch, readWallLine(hotel.front));
  const body = new BodyCollector(bodyShapes(), front.at(0, 0, 0), front.turn);
  drawCanopy(body);
  drawSupports(tools, front, body, hotel.supports);
  drawGable(body);
  drawFlags(body, hotel.flags);
  body.addTo(group, tools.kit.materials.painted);
  front.face(letters.name, [-7.5, 7.5], [4.75, 5.75], 5.9);
  front.face(letters.gable, [GABLE_M - 1.9, GABLE_M + 1.9], [EAVE_Y + 2.5, EAVE_Y + 2.95], 0.34);
  drawGeraniums(front, hotel.geraniums);
}
