// The room of the shop as a few bodies: everything that stands still, the turning spit and the glass
import { DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial } from 'three';
import type { DoenerContent } from '../../../content/schemas/doener';
import { createRandomFor } from '../../../shared/random';
import { CASE, drawCounter, drawSpit } from './counter';
import { COUNTER, DOOR, OPENING, SPIT, WINDOW, type ShopPlace } from './layout';
import { LitShapes, type RoomPoint } from './lit-shapes';
import { paintRoomPicture } from './picture';
import { drawRoom, LAMPS } from './room';
import { drawSeats } from './seats';

const SEED = 41;
/** One turn in about 20 seconds */
const SPIT_SPEED = 0.32;
const SPIT_UP = 0.93;
/** From the burners, it also turns with the meat, so it is the same on all sides */
const EMBER = [0.5, 0.34, 0.22] as const;

function createGlass(place: ShopPlace, floorUp: number): Mesh {
  const shapes = new LitShapes([], ([along, depth, up]) => place.at(along, depth, up));
  const pane = (from: RoomPoint, across: RoomPoint, up: RoomPoint): void => {
    shapes.face(from, across, up, [0, -1, 0], { glow: 1, repeat: 10, color: 0xffffff });
  };
  const top = OPENING.top - floorUp;
  pane([WINDOW.from, 0, WINDOW.sill], [WINDOW.to - WINDOW.from, 0, 0], [0, 0, top - WINDOW.sill]);
  pane([DOOR.from, 0, DOOR.height], [DOOR.to - DOOR.from, 0, 0], [0, 0, top - DOOR.height]);
  // The open door stands against the left wall
  pane([DOOR.from, 0.1, 0.08], [0, DOOR.to - DOOR.from, 0], [0, 0, DOOR.height - 0.1]);
  const front = COUNTER.along + 0.06;
  pane([front, CASE.from, COUNTER.height], [0, CASE.to - CASE.from, 0], [0, 0, CASE.height]);
  pane(
    [front, CASE.from, COUNTER.height + CASE.height],
    [0, CASE.to - CASE.from, 0],
    [CASE.width * 0.7, 0, 0],
  );
  const geometry = shapes.geometry();
  geometry.deleteAttribute('color');
  geometry.computeVertexNormals();
  const material = new MeshStandardMaterial({
    color: 0xdfe9ec,
    transparent: true,
    opacity: 0.16,
    roughness: 0.08,
    side: DoubleSide,
    depthWrite: false,
  });
  return new Mesh(geometry, material);
}

function drawDoorFrame(shapes: LitShapes): void {
  const look = { color: 0x1d1e1f };
  const [near, far] = [0.1, 0.1 + DOOR.to - DOOR.from];
  const [left, right] = [DOOR.from - 0.02, DOOR.from + 0.02];
  for (const depth of [near, far - 0.07])
    shapes.box([left, depth, 0.01], [right, depth + 0.07, DOOR.height - 0.02], look);
  for (const up of [0.01, DOOR.height - 0.1]) shapes.box([left, near, up], [right, far, up + 0.08], look);
  shapes.box([right, far - 0.14, 0.8], [right + 0.05, far - 0.11, 1.3], { color: 0xa9aeb1 });
}

export class ShopRoom {
  readonly group = new Group();
  readonly #spit: Mesh;
  readonly #release: (() => void)[] = [];

  constructor(content: DoenerContent, place: ShopPlace, pictureScale: number) {
    const random = createRandomFor(SEED);
    const map = paintRoomPicture(content, random, pictureScale);
    const material = new MeshBasicMaterial({ map, vertexColors: true, side: DoubleSide });
    const still = new LitShapes(LAMPS, ([along, depth, up]) => place.at(along, depth, up));
    drawRoom(still, random);
    drawCounter(still);
    drawSeats(still);
    drawDoorFrame(still);
    // Around its own axis: along, up and into the house
    const turning = new LitShapes(
      [0, 1, 2, 3].map((i) => ({
        at: [Math.cos((i * Math.PI) / 2), Math.sin((i * Math.PI) / 2), 0.6] as const,
        light: EMBER,
      })),
      ([x, depth, up]) => [x, up, -depth],
    );
    drawSpit(turning);
    const glass = createGlass(place, content.floor - content.front.base);
    this.#spit = new Mesh(turning.geometry(), material);
    this.#spit.position.set(...place.at(SPIT.along, SPIT.depth, SPIT_UP));
    const body = new Mesh(still.geometry(), material);
    this.group.add(body, this.#spit, glass);
    for (const { geometry } of [body, this.#spit, glass])
      this.#release.push(() => {
        geometry.dispose();
      });
    this.#release.push(() => {
      map.dispose();
      material.dispose();
      (glass.material as MeshStandardMaterial).dispose();
    });
  }

  update(seconds: number): void {
    this.#spit.rotation.y += seconds * SPIT_SPEED;
  }

  dispose(): void {
    this.group.removeFromParent();
    for (const release of this.#release) release();
  }
}
