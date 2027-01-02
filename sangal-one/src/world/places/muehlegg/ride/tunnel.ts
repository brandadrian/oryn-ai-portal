// Inside of the tunnel: rock tube, track and lamps. The light of the car is painted into the colours of the tube
import {
  BackSide,
  BoxGeometry,
  BufferAttribute,
  CircleGeometry,
  Curve,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  RepeatWrapping,
  TubeGeometry,
  Vector3,
} from 'three';
import type { Random } from '../../../../shared/random';
import { addGrain, paintTexture } from '../../../rendering/canvas-texture';
import { mergeMeshes } from '../../../rendering/merge-meshes';

const RADIUS = 2.4;
/** The middle of the tube above the floor of the car */
const AXIS = 1.2;
const SIDES = 14;
const SEGMENTS_M = 2;
const LAMPS_EVERY_M = 12;
const SLEEPERS_EVERY_M = 1.4;
const LIGHT_M = 30;
const DIM = 0.16;
const DAYLIGHT = 0xdfe9ee;

class Lifted {
  constructor(
    readonly curve: Curve<Vector3>,
    readonly length: number,
  ) {}

  /** A point `metres` along the way, moved sideways and up */
  at(metres: number, side = 0, up = 0): Vector3 {
    const share = Math.max(0, Math.min(1, metres / this.length));
    const point = this.curve.getPointAt(share);
    const along = this.curve.getTangentAt(share);
    const across = new Vector3(-along.z, 0, along.x).normalize();
    return point.addScaledVector(across, side).add(new Vector3(0, up, 0));
  }
}

export interface RideTunnel {
  group: Group;
  /** Lights the walls around the car, `metres` along the way. `direction` is 1 uphill and -1 downhill */
  light: (metres: number, direction: number) => void;
}

/** The middle of the tube: a part of the way, lifted */
class Axis extends Curve<Vector3> {
  constructor(
    readonly way: Lifted,
    readonly from: number,
    readonly length: number,
  ) {
    super();
  }

  override getPoint(share: number, target = new Vector3()): Vector3 {
    return target.copy(this.way.at(this.from + share * this.length, 0, AXIS));
  }
}

function paintRock(random: Random, length: number) {
  const rock = paintTexture(256, 256, (context, fill) => {
    fill(0, 0, 256, 256, '#8c877c');
    for (let i = 0; i < 260; i++) {
      const tone = 100 + Math.floor(random() * 90);
      const colour = `rgb(${tone},${tone - 5},${tone - 16})`;
      fill(random() * 256, random() * 256, 6 + random() * 30, 3 + random() * 10, colour);
    }
    fill(0, 0, 6, 256, '#5d594f');
    addGrain(context, 14, random);
  });
  rock.wrapS = rock.wrapT = RepeatWrapping;
  rock.repeat.set(Math.round(length / 4), 3);
  return rock;
}

/** Rails, sleepers, the bed below them and the lamps on the wall */
function layTrack(group: Group, way: Lifted, [from, to]: readonly [number, number]): void {
  const block = (size: readonly [number, number, number], color: number) => {
    const geometry = new BoxGeometry(...size);
    const material = new MeshBasicMaterial({ color, fog: false });
    return (metres: number, side: number, up: number) => {
      const mesh = new Mesh(geometry, material);
      mesh.position.copy(way.at(metres, side, up));
      mesh.lookAt(way.at(metres + 1, side, up));
      group.add(mesh);
    };
  };
  const rail = block([0.08, 0.1, 1.05], 0x8c8f92);
  const sleeper = block([1.8, 0.12, 0.24], 0x3a342d);
  const bed = block([2.6, 0.1, 1.05], 0x4b4943);
  const lamp = block([0.08, 0.16, 0.5], 0xfff1c4);
  for (let metres = from; metres < to; metres += 1) {
    for (const side of [-0.6, 0.6]) rail(metres, side, -0.55);
    bed(metres, 0, -0.75);
  }
  for (let metres = from; metres < to; metres += SLEEPERS_EVERY_M) sleeper(metres, 0, -0.65);
  for (let metres = from + 6; metres < to; metres += LAMPS_EVERY_M) lamp(metres, -2.2, 1.9);
}

export function createRideTunnel(
  curve: Curve<Vector3>,
  [from, to]: readonly [number, number],
  random: Random,
): RideTunnel {
  const way = new Lifted(curve, curve.getLength());
  const group = new Group();
  const length = to - from;
  const segments = Math.round(length / SEGMENTS_M);
  const tube = new TubeGeometry(new Axis(way, from, length), segments, RADIUS, SIDES, false);
  const colors = new BufferAttribute(new Float32Array((segments + 1) * (SIDES + 1) * 3), 3);
  tube.setAttribute('color', colors);
  const rock = paintRock(random, length);
  group.add(
    new Mesh(tube, new MeshBasicMaterial({ map: rock, side: BackSide, vertexColors: true, fog: false })),
  );
  // Daylight at both ends
  for (const metres of [from, to]) {
    const day = new Mesh(
      new CircleGeometry(RADIUS, 20),
      new MeshBasicMaterial({ color: DAYLIGHT, side: DoubleSide, fog: false }),
    );
    day.position.copy(way.at(metres, 0, AXIS));
    day.lookAt(way.at(metres + (metres === from ? 1 : -1), 0, AXIS));
    group.add(day);
  }
  const track = new Group();
  layTrack(track, way, [from, to]);
  mergeMeshes(track);
  group.add(track);

  return {
    group,
    light: (metres, direction) => {
      for (let ring = 0; ring <= segments; ring++) {
        const ahead = (from + (ring / segments) * length - metres) * direction;
        // The headlights reach further ahead than back
        const reach = ahead > 0 ? LIGHT_M : LIGHT_M / 3;
        const shine = DIM + (1 - DIM) * Math.max(0, 1 - Math.abs(ahead) / reach);
        for (let side = 0; side <= SIDES; side++)
          colors.setXYZ(ring * (SIDES + 1) + side, shine, shine, shine * 0.95);
      }
      colors.needsUpdate = true;
    },
  };
}
