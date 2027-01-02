// The Glace in the hand and the seller in the Milchhüsli
import { Group } from 'three';
import type { Figure, FigureKit, PartList } from './figure-kit';

const CONE = 0xc9924e;

/** Cone with a scoop, held in the hand of an arm. The colour is set by choosing one of the scoops. */
export function createGlace(kit: Pick<FigureKit, 'parts' | 'shapes'>, colors: readonly string[]) {
  const group = new Group();
  const { shapes } = kit;
  kit.parts().bar(CONE, [0, -0.09, 0], [0, 0.04, 0], 0.045).mesh(group);
  const scoops = colors.map((color) => {
    const scoop = new Group();
    kit
      .parts()
      .add(shapes.ball, Number.parseInt(color.slice(1), 16), 0, 0.07, 0, 0.09, 0.09, 0.09)
      .mesh(scoop);
    group.add(scoop);
    return scoop;
  });
  // The crowd batch would draw it without its colours and even when it is hidden
  group.traverse((part) => (part.userData.own = true));
  // In the left hand, upright while the arm is bent
  group.position.set(0, -0.57, 0.08);
  group.rotation.x = 1.2;
  group.visible = false;
  return {
    group,
    show(index: number): void {
      group.visible = true;
      scoops.forEach((scoop, i) => {
        scoop.visible = i === index;
      });
    },
  };
}

/** Invented seller with an apron */
export function createSeller(kit: Pick<FigureKit, 'body' | 'face' | 'shapes'>): Figure {
  const { shapes } = kit;
  return kit.body({
    coat: 0xf2f2ee,
    pants: 0x35506b,
    skin: 0xe2b394,
    shoe: 0x2a2622,
    face: kit.face,
    torso(torso: PartList) {
      torso.add(shapes.cube, 0x3f7a34, 0, 1.05, 0.17, 0.32, 0.5, 0.02);
    },
    head(head: PartList) {
      head.add(shapes.ball, 0x6b4330, 0, 0.21, -0.01, 0.23, 0.15, 0.24);
    },
  });
}
