import {
  CylinderGeometry,
  DoubleSide,
  LatheGeometry,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  Vector2,
  type BufferGeometry,
  type Material,
  type Texture,
} from 'three';

const SHIRT_OUTLINE: [number, number][] = [
  [0, 0.839],
  [0.199, 0.84],
  [0.202, 0.88],
  [0.184, 0.997],
  [0.18, 1.12],
  [0.208, 1.28],
  [0.213, 1.345],
  [0.223, 1.38],
  [0.21, 1.4],
  [0.121, 1.433],
  [0.073, 1.445],
  [0, 1.443],
];

export interface PasserShapes {
  body: BufferGeometry;
  /** Four faces cut from the picture of faces, one for each style. */
  faces: BufferGeometry[];
  shirt: BufferGeometry;
  trousers: BufferGeometry;
  sleeves: BufferGeometry;
  /** Round soft shadow under a person. */
  blob: MeshBasicMaterial;
  portrait: Material;
}

/** The faces take their part of the picture: two by two faces on one sheet. */
function createFace(style: number): BufferGeometry {
  const geometry = new SphereGeometry(0.5, 20, 16, 0.13, Math.PI - 0.26, 0.51, 2.24);
  const { uv, position } = geometry.attributes;
  if (!uv || !position) return geometry;
  for (let j = 0; j < uv.count; j++) {
    const across = 0.5 + position.getX(j) * 0.94;
    const up = 0.5 + (position.getY(j) + 0.02) * 1.05;
    uv.setXY(
      j,
      ((style % 2) + across) * 0.5,
      (1 - Math.floor(style / 2) + Math.max(0.016, Math.min(0.974, up))) * 0.5,
    );
  }
  return geometry;
}

/** The shared shapes of all passers-by. `shadowMap` is the painted soft shadow, `facesPicture` the sheet of faces. */
export function createPasserShapes(shadowMap: Texture, facesPicture: Texture): PasserShapes {
  return {
    body: new SphereGeometry(0.5, 9, 7),
    faces: Array.from({ length: 4 }, (_, style) => createFace(style)),
    shirt: new LatheGeometry(
      SHIRT_OUTLINE.map(([radius, height]) => new Vector2(radius, height)),
      18,
    ),
    trousers: new CylinderGeometry(0.46, 0.37, 1, 12),
    sleeves: new CylinderGeometry(0.47, 0.5, 1, 12),
    blob: new MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false }),
    portrait: new MeshStandardMaterial({ map: facesPicture, color: 0xffffff, side: DoubleSide }),
  };
}
