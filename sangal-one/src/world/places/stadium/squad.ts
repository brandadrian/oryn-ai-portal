// Players and coaches running out: standing figures from the body parts of the passers-by, one series per shape
import { Color, InstancedMesh, Matrix4, Object3D, type BufferGeometry, type Material } from 'three';
import type { Random } from '../../../shared/random';
import { Y0, toWorld } from './plan';

export interface SquadShapes {
  body: BufferGeometry;
  shirt: BufferGeometry;
  trousers: BufferGeometry;
  material: Material;
}

/** Middle and size of a body part in the frame of its figure */
type Pose = readonly [x: number, y: number, z: number, width: number, height: number, depth: number];

class Figures {
  readonly lots = new Map<BufferGeometry, [Matrix4, number][]>();
  readonly #part = new Object3D();
  readonly base = new Object3D();

  add(geo: BufferGeometry, [x, y, z, w, h, d]: Pose, color: number, tilt = 0): void {
    this.#part.position.set(x, y, z);
    this.#part.scale.set(w, h, d);
    this.#part.rotation.set(tilt, 0, 0);
    this.#part.updateMatrix();
    let lot = this.lots.get(geo);
    if (!lot) this.lots.set(geo, (lot = []));
    lot.push([this.base.matrix.clone().multiply(this.#part.matrix), color]);
  }
}

interface Look {
  run: number;
  shirt: number;
  hose: number;
  skin: number;
  isCoach: boolean;
}

/** Legs and arms, swinging while running */
function addLimbs(
  figures: Figures,
  shapes: SquadShapes,
  { run, shirt, hose, skin, isCoach }: Look,
  random: Random,
): void {
  const { body, trousers } = shapes;
  for (const s of [-1, 1]) {
    const w = s * run;
    figures.add(trousers, [s * 0.1, 0.68, -Math.sin(w) * 0.2, 0.2, 0.42, 0.22], hose, w);
    figures.add(
      trousers,
      [s * 0.1, 0.27, -Math.sin(w) * 0.5 - (s < 0 ? run * 0.25 : 0), 0.13, 0.5, 0.14],
      isCoach ? hose : skin,
      w + (s < 0 ? run * 1.1 : 0),
    );
    figures.add(
      body,
      [s * 0.1, 0.05, -Math.sin(w) * 0.62 - (s < 0 ? run * 0.45 : 0) + 0.05, 0.11, 0.1, 0.28],
      0xf2f2ec,
    );
    figures.add(
      trousers,
      [s * 0.25, 1.13, Math.sin(w) * 0.22, 0.11, 0.55, 0.11],
      random() < 0.5 ? skin : shirt,
      -w,
    );
  }
}

const SKINS = [0xe2ac86, 0xb97a55, 0x8a5a3c];
const HAIRS = [0x2b211a, 0x5a3d26, 0xb08d52];

/** Player number i, the first two are the goalkeepers, the last two the coaches */
function addPerson(figures: Figures, shapes: SquadShapes, i: number, random: Random): void {
  const team = i % 2;
  let u = -44 + random() * 88;
  let v = -26 + random() * 52;
  const isCoach = i > 19;
  if (isCoach) {
    u = i * 8 - 164;
    v = -36.3;
  }
  let [x, z] = toWorld(u, v);
  const keeper = i === 0 ? -50 : i === 1 ? 50 : null;
  if (keeper !== null) {
    u = keeper;
    v = random() * 3 - 1.5;
    [x, z] = toWorld(u, v);
  }
  const run = isCoach ? 0.05 : random() < 0.6 ? 0.35 + random() * 0.45 : 0.08;
  const shirt = isCoach ? 0x1d2326 : keeper !== null ? 0xf0c32c : team ? 0x0f8a47 : 0xf2f2ec;
  const hose = isCoach ? 0x1d2326 : team ? 0xf2f2ec : 0x1d2326;
  const skin = SKINS[Math.floor(random() * 3)] ?? 0;
  const hair = HAIRS[Math.floor(random() * 3)] ?? 0;
  figures.base.position.set(x, Y0 + 0.06, z);
  figures.base.rotation.y = random() * 7;
  figures.base.updateMatrix();
  figures.add(shapes.shirt, [0, 0, 0, 1.1, 1, 0.9], shirt);
  figures.add(shapes.body, [0, 1.59, 0.01, 0.2, 0.28, 0.22], skin);
  figures.add(shapes.body, [0, 1.67, -0.03, 0.22, 0.19, 0.24], hair);
  figures.add(shapes.body, [0, 0.89, 0, 0.34, 0.26, 0.26], hose);
  addLimbs(figures, shapes, { run, shirt, hose, skin, isCoach }, random);
}

/** 22 people on the pitch and nine balls */
export function drawSquad(group: Object3D, shapes: SquadShapes, random: Random): void {
  const figures = new Figures();
  for (let i = 0; i < 22; i++) addPerson(figures, shapes, i, random);
  for (let i = 0; i < 9; i++) {
    const [x, z] = toWorld(-40 + random() * 80, -24 + random() * 48);
    figures.base.position.set(x, Y0 + 0.16, z);
    figures.base.updateMatrix();
    figures.add(shapes.body, [0, 0, 0, 0.23, 0.23, 0.23], 0xffffff);
  }
  const tone = new Color();
  for (const [geo, lot] of figures.lots) {
    const mesh = new InstancedMesh(geo, shapes.material, lot.length);
    lot.forEach(([matrix, color], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, tone.set(color));
    });
    mesh.computeBoundingSphere();
    mesh.castShadow = geo === shapes.shirt || geo === shapes.trousers;
    group.add(mesh);
  }
}
