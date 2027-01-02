import {
  Color,
  CylinderGeometry,
  DoubleSide,
  Euler,
  Float32BufferAttribute,
  Group,
  BufferGeometry,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
  type Object3D,
} from 'three';
import type { BodyLook, Figure, PartList, UpperBodyPose } from './figure-kit';

type Triple = [number, number, number];

/** What the figures are built from: the shared shapes, and what the game does with a finished figure. */
export interface FigureTools {
  shirt: BufferGeometry;
  sleeves: BufferGeometry;
  trousers: BufferGeometry;
  addToScene: (object: Object3D) => void;
  /** The soft shadow under a figure. */
  addShadow: (group: Group, width: number, depth: number) => void;
}

/** A figure with the pose it is bending towards, and a stand-in that bubbles and sounds can follow. */
export interface PosedFigure extends Figure {
  pose: [number[], number[], number[]];
  stand: { group: { position: Vector3; readonly visible: boolean } };
}

const UP = new Vector3(0, 1, 0);

/** The two shapes that most parts are cut from: a rod and a ball. */
export function createPartShapes(): { rod: BufferGeometry; round: BufferGeometry } {
  return { rod: new CylinderGeometry(0.5, 0.5, 1, 10), round: new SphereGeometry(0.5, 14, 10) };
}

/** The builder of part lists: collects shapes (shape, colour, place, size, turn) and merges them into one mesh. */
export function createPartsBuilder(rod: BufferGeometry): () => PartList {
  const cloth = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide });
  return () => {
    const position: number[] = [];
    const normal: number[] = [];
    const color: number[] = [];
    const paint = new Color();
    const matrix = new Matrix4();
    const quaternion = new Quaternion();
    const put = (shape: BufferGeometry, tint: number, at: Triple, size: Triple, turn: Quaternion) => {
      const geometry = shape.index ? shape.toNonIndexed() : shape.clone();
      matrix.compose(new Vector3(...at), turn, new Vector3(...size));
      geometry.applyMatrix4(matrix);
      const { position: corners, normal: normals } = geometry.attributes;
      if (!corners || !normals) return;
      position.push(...corners.array);
      normal.push(...normals.array);
      paint.set(tint);
      for (let i = corners.count; i--;) color.push(paint.r, paint.g, paint.b);
    };
    const list: PartList = {
      // eslint-disable-next-line max-params -- the part list keeps the call of the former scripts
      add(shape, tint, x, y, z, width, height, depth, turnX = 0, turnY = 0, turnZ = 0) {
        const turn = new Quaternion().setFromEuler(new Euler(turnX, turnY, turnZ));
        put(shape, tint, [x, y, z], [width, height, depth], turn);
        return list;
      },
      // A rod from one point to another
      // eslint-disable-next-line max-params -- same call as before
      bar(tint, from, to, width, depth = width, shape = rod) {
        const start = new Vector3(...from);
        const way = new Vector3(...to).sub(start);
        const length = way.length();
        put(
          shape,
          tint,
          start.addScaledVector(way, 0.5).toArray(),
          [width, length, depth],
          quaternion.setFromUnitVectors(UP, way.normalize()),
        );
        return list;
      },
      mesh(parent) {
        const geometry = new BufferGeometry();
        geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
        geometry.setAttribute('normal', new Float32BufferAttribute(normal, 3));
        geometry.setAttribute('color', new Float32BufferAttribute(color, 3));
        const mesh = new Mesh(geometry, cloth);
        parent.add(mesh);
        mesh.castShadow = false;
        mesh.receiveShadow = true;
        return mesh;
      },
    };
    return list;
  };
}

interface BodyParts {
  parts: () => PartList;
  rod: BufferGeometry;
  round: BufferGeometry;
  shirt: BufferGeometry;
  sleeves: BufferGeometry;
  trousers: BufferGeometry;
}

function addTorsoAndHead(kit: BodyParts, look: BodyLook, group: Group): Group {
  const { parts, rod, round, shirt } = kit;
  const torso = parts();
  const head = new Group();
  torso
    .add(shirt, look.coat, 0, 0, 0, look.wide === undefined || look.wide === 0 ? 1.1 : look.wide, 1, 0.88)
    .add(round, look.pants, 0, 0.887, 0, 0.33, 0.226, 0.245)
    .add(rod, look.skin, 0, 1.45, 0, 0.118, 0.13, 0.13);
  look.torso?.(torso);
  torso.mesh(group);
  head.position.set(0, 1.47, 0);
  group.add(head);
  const skull = parts().add(round, look.skin, 0, 0.12, 0.017, 0.202, 0.286, 0.221);
  for (const side of [-1, 1]) skull.add(round, look.skin, side * 0.1, 0.102, 0.012, 0.035, 0.067, 0.04);
  look.head(skull);
  skull.mesh(head);
  const face = new Mesh(look.face[0], look.face[1]);
  face.position.set(0, 0.119, 0.022);
  head.add(face);
  face.scale.set(0.207, 0.288, 0.229);
  face.castShadow = false;
  face.receiveShadow = true;
  return head;
}

/** One arm with its elbow and one leg with its knee; returns the joints. */
function addLimbs(kit: BodyParts, look: BodyLook, group: Group, side: number) {
  const { parts, round, sleeves, trousers } = kit;
  const arm = new Group();
  const elbow = new Group();
  const hip = new Group();
  const knee = new Group();
  group.add(arm, hip);
  arm.add(elbow);
  hip.add(knee);
  arm.position.set(side * 0.218, 1.376, 0);
  elbow.position.y = -0.27;
  hip.position.set(side * 0.103, 0.9, 0);
  knee.position.y = -0.42;
  const upper = parts()
    .add(round, look.coat, 0, -0.02, 0, 0.127, 0.135, 0.16)
    .add(sleeves, look.coat, 0, -0.14, 0, 0.122, 0.27, 0.155);
  look.arm?.(upper);
  upper.mesh(arm);
  const fore = parts()
    .add(round, look.coat, 0, 0, 0, 0.118, 0.12, 0.135)
    .add(sleeves, look.coat, 0, -0.13, 0, 0.106, 0.25, 0.12);
  look.fore?.(fore);
  fore
    .add(round, look.skin, 0, -0.315, 0.01, 0.078, 0.135, 0.1)
    .add(round, look.skin, -side * 0.035, -0.295, 0.035, 0.032, 0.085, 0.036)
    .mesh(elbow);
  parts().add(trousers, look.pants, 0, -0.195, 0, 0.2, 0.46, 0.222).mesh(hip);
  const sole = look.sole === undefined || look.sole === 0 ? 0xb6b5b2 : look.sole;
  parts()
    .add(round, look.pants, 0, 0, 0, 0.156, 0.156, 0.158)
    .add(trousers, look.pants, 0, -0.19, 0, 0.158, 0.438, 0.165)
    .add(round, look.shoe, 0, -0.39, 0.055, 0.142, 0.134, 0.28)
    .add(round, sole, 0, -0.44, 0.055, 0.145, 0.043, 0.295)
    .mesh(knee);
  return { arm: { arm, elbow, s: side }, leg: { hip, knee, s: side } };
}

/** A body with head, elbows and knees. Measures are those of the passers-by (people.js). */
export function createBodyBuilder(
  tools: FigureTools,
  parts: () => PartList,
  shapes: { rod: BufferGeometry; round: BufferGeometry },
): (look: BodyLook) => PosedFigure {
  const kit = { parts, ...shapes, shirt: tools.shirt, sleeves: tools.sleeves, trousers: tools.trousers };
  return (look) => {
    const group = new Group();
    group.visible = false;
    tools.addToScene(group);
    const head = addTorsoAndHead(kit, look, group);
    const sides = [-1, 1].map((side) => addLimbs(kit, look, group, side));
    tools.addShadow(group, 1.27, 1.12);
    return {
      group,
      head,
      arms: sides.map((joints) => joints.arm),
      legs: sides.map((joints) => joints.leg),
      // For each arm [shoulder forwards, shoulder sideways, elbow forwards, elbow sideways], then the head [nod, turn]
      pose: [
        [0, 0.1, -0.2, 0],
        [0, 0.1, -0.2, 0],
        [0, 0],
      ],
      stand: {
        group: {
          position: group.position,
          get visible() {
            return group.visible;
          },
        },
      },
    };
  };
}

/** Moves the pose of a figure towards a goal, a little with each call. `rate` is how fast, per second. */
export function bend(figure: PosedFigure, goal: UpperBodyPose, seconds: number, rate = 9): void {
  const share = Math.min(1, seconds * rate);
  goal.forEach((part, i) => {
    part.forEach((value, j) => {
      const row = figure.pose[i];
      if (row) row[j] = (row[j] ?? 0) + (value - (row[j] ?? 0)) * share;
    });
  });
  figure.arms.forEach(({ arm, elbow, s }, i) => {
    const [shoulderX = 0, shoulderZ = 0, elbowX = 0, elbowZ = 0] = figure.pose[i] ?? [];
    arm.rotation.set(shoulderX, 0, s * shoulderZ);
    elbow.rotation.set(elbowX, 0, s * elbowZ);
  });
  figure.head.rotation.set(figure.pose[2][0] ?? 0, figure.pose[2][1] ?? 0, 0, 'YXZ');
}

export const angleBetween = (from: number, to: number) =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** Turns a figure towards a direction, a little with each call. */
export function turnTo(figure: { group: Group; yaw: number }, yaw: number, seconds: number, rate = 5): void {
  figure.yaw += angleBetween(figure.yaw, yaw) * Math.min(1, seconds * rate);
  figure.group.rotation.y = figure.yaw;
}
