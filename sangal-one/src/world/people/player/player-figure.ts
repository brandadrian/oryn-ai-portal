import { Group, type Object3D } from 'three';
import type { CharacterId } from '../../../domain/people/player-character';
import { addFace } from './face';
import { addLimbs, type PlayerLimbs } from './limbs';
import { PLAYER_LOOKS } from './looks';
import { createFigureMaterials, type FigureMaterials } from './materials';
import { PartCollector, type PartTaker } from './part-collector';
import { addSabaFeatures, addSabaModelFeatures } from './saba-head';
import { createFigureShapes, type FigureShapes, type Ring } from './shapes';
import { createSkull } from './skull';
import { addTorso } from './torso';
import { addUeliFeatures, addUeliModelFeatures } from './ueli-head';

export interface PlayerFigure {
  /** Everything that goes into the group of the player. */
  parts: Object3D[];
  limbs: PlayerLimbs[];
  head: Group;
}

/** Shapes and materials that all figures of the player share. */
export interface PlayerFigureKit {
  shapes: FigureShapes;
  materials: FigureMaterials;
}

const NECK: readonly Ring[] = [
  [-0.04, 0.07, 0.066, 0.072],
  [0.03, 0.064, 0.062, 0.068],
  [0.09, 0.066, 0.064, 0.07],
];
/** Middle of the skull above and in front of the joint of the neck. */
const SKULL_UP = 0.135;
const SKULL_FORWARD = 0.006;

type AddFeatures = (head: PartTaker, kit: PlayerFigureKit) => void;

const FEATURES: Record<CharacterId, AddFeatures> = {
  saba: (head, { shapes }) => {
    addSabaFeatures(head, shapes);
  },
  ueli: (head, { shapes, materials }) => {
    addUeliFeatures(head, shapes, materials.shiny);
  },
};

export const createPlayerFigureKit = (isFine: boolean): PlayerFigureKit => ({
  shapes: createFigureShapes(isFine),
  materials: createFigureMaterials(),
});

/** Eyes of the simple head, measured from the middle of its skull. */
export const SKULL_EYES = { x: 0.043, y: 0.022, z: 0.103 };

/** Only what makes the head recognisable: hair, glasses, moustache or toothpick, around the middle of the skull. */
export function createHeadFeatures(kit: PlayerFigureKit, id: CharacterId): Group {
  const group = new Group();
  const parts = new PartCollector(kit.materials.plain);
  if (id === 'saba') addSabaModelFeatures(parts, kit.shapes);
  else addUeliModelFeatures(parts, kit.shapes, kit.materials.shiny);
  parts.build(group);
  return group;
}

/** Builds a figure of the player: finer than the passers-by, with the same joints. */
export function createPlayerFigure(kit: PlayerFigureKit, id: CharacterId): PlayerFigure {
  const look = PLAYER_LOOKS[id];
  const group = new Group();
  addTorso(group, look, kit.shapes, kit.materials);
  const head = createHead(kit, id);
  group.add(head);
  const limbs = [-1, 1].map((side) => addLimbs(group, side, { look, ...kit }));
  return { parts: [...group.children], limbs, head };
}

function createHead(kit: PlayerFigureKit, id: CharacterId): Group {
  const { shapes, materials } = kit;
  const { face, chinWidth } = PLAYER_LOOKS[id];
  const head = new Group();
  head.position.set(0, 1.47, 0.005);
  const parts = new PartCollector(materials.plain)
    .add(shapes.loft(NECK), face.skin, [0, 0, 0])
    .add(shapes.ball, face.skin, [0, 0.052, 0.052], [chinWidth, 0.07, 0.1], { turn: [0.2, 0, 0] });
  const skull = parts.shifted(SKULL_UP, SKULL_FORWARD);
  skull.add(createSkull(shapes.createFineBall(), face), 0, [0, 0, 0]);
  addFace(skull, shapes.ball, face);
  FEATURES[id](skull, kit);
  parts.build(head);
  return head;
}
