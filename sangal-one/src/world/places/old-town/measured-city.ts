/**
 * The measured old town as the former scripts read it (data/2027/city.json and buildings.bin).
 * Some walls are moved or split by the houses of the old town before the facades are built.
 */
export type MeasuredWall = [
  fromX: number,
  fromZ: number,
  toX: number,
  toZ: number,
  base: number,
  eave: number,
  ridge: number,
  /** 1 if it looks at a street */
  isAtStreet: number,
  /** 1 if it stands on a lower part of the house */
  isRaised: number,
  /** Key of the shop that the measurement found behind this wall */
  shopKey: string,
  /** Number of the part house if a house is split into several */
  owner?: string,
];

export type MeasuredHouse = [
  id: string,
  kind: number,
  x: number,
  z: number,
  height: number,
  /** Number of triangles of its roof in the shapes */
  roofTriangles: number,
  walls: MeasuredWall[],
];

export interface MeasuredCity {
  houses: MeasuredHouse[];
  /** Corners of all roof triangles, in fiftieths of a metre, nine values per triangle */
  shapes: Int16Array;
  /** First triangle of the roofs in the shapes */
  roofs: number;
}

/** The house a wall belongs to, which is a part house if the house is split */
export function ownerOf(wall: MeasuredWall, house: MeasuredHouse): string {
  const owner = wall[10];
  return owner === undefined || owner === '' ? house[0] : owner;
}

export const lengthOf = (wall: MeasuredWall): number => Math.hypot(wall[2] - wall[0], wall[3] - wall[1]);
