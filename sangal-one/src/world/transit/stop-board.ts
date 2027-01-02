import { BoxGeometry, Group, Mesh, MeshStandardMaterial, PlaneGeometry, type Material } from 'three';

const POST_HEIGHT = 2.6;
const SCREEN = { width: 1.5, height: 0.75, depth: 0.1 };

/** A departure board on its own post, readable from both sides. `heading` turns it around the post. */
export function createStopBoard(
  { x, y, z, heading }: { x: number; y: number; z: number; heading: number },
  screen: Material,
): Group {
  const metal = new MeshStandardMaterial({ color: 0x3d4447 });
  const board = new Group();
  const post = new Mesh(new BoxGeometry(0.12, POST_HEIGHT, 0.12), metal);
  post.position.y = POST_HEIGHT / 2;
  const middle = POST_HEIGHT + SCREEN.height / 2;
  const frame = new Mesh(new BoxGeometry(SCREEN.width + 0.08, SCREEN.height + 0.08, SCREEN.depth), metal);
  frame.position.y = middle;
  board.add(post, frame);
  for (const side of [1, -1]) {
    const face = new Mesh(new PlaneGeometry(SCREEN.width, SCREEN.height), screen);
    face.position.set(0, middle, side * (SCREEN.depth / 2 + 0.005));
    face.rotation.y = side > 0 ? 0 : Math.PI;
    board.add(face);
  }
  board.position.set(x, y, z);
  board.rotation.y = heading;
  return board;
}
