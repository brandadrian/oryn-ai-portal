import {
  AdditiveBlending,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
} from 'three';

const COLOR = '#cafa76';
const COLUMN = { radius: 0.9, height: 60, opacity: 0.22 };
const RING = { inner: 1.5, outer: 2, opacity: 0.85, aboveGround: 0.12 };
const PULSE_SECONDS = 1.6;

const glow = (opacity: number): MeshBasicMaterial =>
  new MeshBasicMaterial({
    color: COLOR,
    transparent: true,
    opacity,
    side: DoubleSide,
    blending: AdditiveBlending,
    depthWrite: false,
    fog: false,
  });

/** Light column with a ring on the ground. It can be seen from far and nobody bumps into it. */
export class Signpost {
  readonly group = new Group();
  readonly #ring: Mesh;
  #seconds = 0;

  constructor() {
    const { radius, height, opacity } = COLUMN;
    const column = new Mesh(new CylinderGeometry(radius, radius, height, 20, 1, true), glow(opacity));
    column.position.y = height / 2;
    this.#ring = new Mesh(new RingGeometry(RING.inner, RING.outer, 40), glow(RING.opacity));
    this.#ring.rotation.x = -Math.PI / 2;
    this.#ring.position.y = RING.aboveGround;
    this.group.add(column, this.#ring);
    this.group.visible = false;
  }

  hide(): void {
    this.group.visible = false;
  }

  show(x: number, y: number, z: number, seconds: number): void {
    this.#seconds += seconds;
    this.group.visible = true;
    this.group.position.set(x, y, z);
    this.#ring.scale.setScalar(1 + 0.15 * Math.sin((this.#seconds * 2 * Math.PI) / PULSE_SECONDS));
  }
}
