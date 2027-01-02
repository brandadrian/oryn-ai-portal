// Figures of the parks, simplified own shapes: a striding one with raised arms, and the girl with the jug
import {
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
  type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { ParkContent } from '../../../content/schemas/station-parks';
import { radians } from '../../../domain/city/stand-places';
import { placeOn, type ParkSite } from './park-site';

type Joint = readonly [x: number, y: number, z: number];
const PLINTH = { width: 0.75, color: 0x9c998f };
const UP = new Vector3(0, 1, 0);

/** Limb that gets thinner to its end, with a round joint at the start */
function limb(from: Joint, to: Joint, [thick, thin]: readonly [number, number]): BufferGeometry[] {
  const [start, end] = [new Vector3(...from), new Vector3(...to)];
  const way = end.clone().sub(start);
  const bar = new CylinderGeometry(thin, thick, way.length(), 10)
    .applyQuaternion(new Quaternion().setFromUnitVectors(UP, way.clone().normalize()))
    .translate(...start.add(end).multiplyScalar(0.5).toArray());
  return [
    bar,
    new SphereGeometry(thick, 10, 8).translate(...from),
    new SphereGeometry(thin, 10, 8).translate(...to),
  ];
}

const HEAD: Joint = [0, 0.785, 0.03];
/** Legs of the two poses, seen from the front: first the left one */
const STRIDE: readonly (readonly [knee: Joint, foot: Joint])[] = [
  [
    [-0.04, 0.23, 0.1],
    [-0.04, 0.02, 0.13],
  ],
  [
    [0.04, 0.22, -0.04],
    [0.04, 0.03, -0.17],
  ],
];
const STANDING: typeof STRIDE = [
  [
    [-0.036, 0.23, 0.02],
    [-0.036, 0.02, 0],
  ],
  [
    [0.034, 0.23, 0.01],
    [0.034, 0.02, -0.01],
  ],
];

const createLegs = (legs: typeof STRIDE): BufferGeometry[] =>
  legs.flatMap(([knee, foot], index) => {
    const [x, y, z] = foot;
    return [
      ...limb([index ? 0.035 : -0.035, 0.42, 0], knee, [0.043, 0.03]),
      ...limb(knee, foot, [0.03, 0.017]),
      ...limb([x, y - 0.005, z], [x, 0.012, z + 0.06], [0.018, 0.013]),
    ];
  });

const createBody = (): BufferGeometry[] => [
  ...limb([0, 0.43, 0], [0, 0.64, 0.015], [0.068, 0.062]),
  ...limb([-0.07, 0.67, 0.015], [0.07, 0.67, 0.015], [0.032, 0.032]),
  ...limb([0, 0.67, 0.015], [0, 0.74, 0.02], [0.024, 0.022]),
  new SphereGeometry(0.046, 14, 10).scale(0.9, 1.2, 1).translate(...HEAD),
];

/** Ends of the spread fingers, outwards and up from the hand */
const FINGERS = [
  [-0.012, 0.05],
  [0.012, 0.055],
  [0.034, 0.045],
  [0.048, 0.02],
] as const;

/** About 0.9 m high from the feet to the raised hands, looks to +z */
const createStrider = (): BufferGeometry =>
  mergeGeometries([
    ...createLegs(STRIDE),
    ...createBody(),
    ...[-1, 1].flatMap((side) => [
      ...limb([side * 0.08, 0.67, 0.015], [side * 0.2, 0.735, 0.03], [0.025, 0.019]),
      ...limb([side * 0.2, 0.735, 0.03], [side * 0.29, 0.855, 0.05], [0.019, 0.011]),
      ...FINGERS.flatMap(([out, up]) =>
        limb([side * 0.29, 0.855, 0.05], [side * (0.29 + out), 0.855 + up, 0.055], [0.008, 0.005]),
      ),
    ]),
  ]);

/** Height of the standing figure up to the crown of her head, in units of the limbs */
const STANDING_HEIGHT = 0.84;

/** Girl in a long dress, the arms close to the body, with a jug at her right side. One metre high. */
const createJugGirl = (): BufferGeometry =>
  mergeGeometries([
    ...createLegs(STANDING),
    ...createBody(),
    new CylinderGeometry(0.062, 0.095, 0.36, 14).translate(0, 0.3, 0.005),
    new SphereGeometry(0.03, 10, 8).translate(0, 0.79, -0.03),
    ...limb([0.08, 0.67, 0.01], [0.1, 0.53, 0.02], [0.024, 0.02]),
    ...limb([0.1, 0.53, 0.02], [0.06, 0.43, 0.07], [0.02, 0.013]),
    ...limb([-0.08, 0.67, 0.01], [-0.11, 0.54, 0], [0.024, 0.02]),
    ...limb([-0.11, 0.54, 0], [-0.13, 0.43, 0.05], [0.02, 0.013]),
    new SphereGeometry(0.055, 12, 10).scale(1, 1.15, 1).translate(-0.135, 0.37, 0.05),
    new CylinderGeometry(0.03, 0.022, 0.06, 12).translate(-0.135, 0.445, 0.05),
  ]).scale(1 / STANDING_HEIGHT, 1 / STANDING_HEIGHT, 1 / STANDING_HEIGHT);

interface FigurePlace {
  at: readonly [number, number];
  turn: number;
  /** Height of her feet above the sea */
  foot: number;
  height: number;
  color: string;
}

function addFigure(
  site: ParkSite,
  shape: BufferGeometry,
  { at, turn, foot, height, color }: FigurePlace,
  isMetal: boolean,
): void {
  const figure = new Mesh(
    shape.scale(height, height, height),
    new MeshStandardMaterial({ color, roughness: isMetal ? 0.45 : 0.9, metalness: isMetal ? 0.55 : 0 }),
  );
  figure.position.set(at[0], foot, at[1]);
  figure.rotation.y = radians(turn);
  figure.castShadow = true;
  site.group.add(figure);
}

export const addJugGirl = (site: ParkSite, place: FigurePlace): void => {
  addFigure(site, createJugGirl(), place, false);
};

export function drawStatue(
  site: ParkSite,
  { at, turn, height, plinth, bronze }: NonNullable<ParkContent['statue']>,
): void {
  const { place, ground } = placeOn(site, at, radians(turn));
  const { width } = PLINTH;
  place.box([0, ground + plinth / 2, 0], [width, plinth, width], PLINTH.color);
  addFigure(site, createStrider(), { at, turn, height, foot: ground + plinth, color: bronze }, true);
  site.tools.addObstacle({ x: at[0], z: at[1] }, width / 2);
}
