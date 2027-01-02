import { Object3D, TorusGeometry } from 'three';
import type { BufferGeometry } from 'three';
import type { CityBatch } from '../../building-kit/city-batch';
import { createPartDrawer, type TurnedPlace } from './turned-box';

const AXLES = [-0.57, 0.57];
const AXLE_UP_M = 0.36;
const SPOKES = { count: 7, length: 0.31, width: 0.004, color: 0x6e7277 };
const FRAME = { width: 0.043, color: 0x293f4e };
type Tube = readonly [x1: number, y1: number, x2: number, y2: number];
const TUBES: readonly Tube[] = [
  [-0.57, 0.36, -0.18, 0.8],
  [-0.57, 0.36, 0, 0.32],
  [0, 0.32, -0.18, 0.92],
  [-0.15, 0.77, 0.42, 0.8],
  [0, 0.32, 0.42, 0.8],
  [0.57, 0.36, 0.35, 1.01],
];

/** Parked bicycle. `cube` is the body of a box, the tubes are boxes that lean. */
export function drawBicycle(batch: CityBatch, cube: BufferGeometry, place: TurnedPlace): void {
  const [x, z, turn] = place;
  const tire = new TorusGeometry(0.342, 0.026, 6, 22);
  const rim = new TorusGeometry(0.318, 0.011, 4, 20);
  const part = createPartDrawer(batch, place);
  const tube = ([x1, y1, x2, y2]: Tube, width: number, color: number) => {
    const pose = new Object3D();
    const middle = (x1 + x2) * 0.5;
    pose.position.set(x + middle * Math.cos(turn), (y1 + y2) / 2, z - middle * Math.sin(turn));
    pose.rotation.set(0, turn, Math.atan2(y2 - y1, x2 - x1), 'YXZ');
    pose.scale.set(Math.hypot(x2 - x1, y2 - y1), width, width);
    pose.updateMatrix();
    batch.addCopy(cube, pose.matrix, color);
  };
  for (const axle of AXLES) {
    part([axle, AXLE_UP_M, 0], [1, 1, 1], 0x1b2225, tire);
    part([axle, AXLE_UP_M, 0], [1, 1, 1], 0xa5b1b5, rim);
    for (let spoke = 0; spoke < SPOKES.count; spoke++) {
      const angle = (spoke * Math.PI) / SPOKES.count;
      const [across, up] = [SPOKES.length * Math.cos(angle), SPOKES.length * Math.sin(angle)];
      tube([axle - across, AXLE_UP_M - up, axle + across, AXLE_UP_M + up], SPOKES.width, SPOKES.color);
    }
  }
  for (const line of TUBES) tube(line, FRAME.width, FRAME.color);
  part([-0.2, 0.955, 0], [0.28, 0.055, 0.16], 0x593c2a);
  part([0.36, 1.02, 0], [0.04, 0.043, 0.58], 0x262829);
}
