import { CatmullRomCurve3, Vector3 } from 'three';
import type { GroundAt } from './seat-shapes';
import type { Ring, SoftMesh } from './soft-mesh';

const SOFA_STEPS = 34;

/** Curved sofa: cross section [backwards, height] along a curve. Returns nine places along it. */
export function addSofa(
  mesh: SoftMesh,
  groundAt: GroundAt,
  [points, profile]: [readonly (readonly [number, number])[], readonly (readonly [number, number])[]],
): Vector3[] {
  const curve = new CatmullRomCurve3(points.map(([x, z]) => new Vector3(x, 0, z)));
  const rings: Ring[] = [];
  for (let i = 0; i <= SOFA_STEPS; i++) {
    const share = i / SOFA_STEPS;
    const point = curve.getPointAt(share);
    const tangent = curve.getTangentAt(share);
    const end = Math.sqrt(1 - Math.max(0, 1 - Math.min(share, 1 - share) * 9) ** 2);
    rings.push(
      profile.map(([back, up]) => {
        const reach = 0.5 + (back - 0.5) * (0.25 + 0.75 * end);
        return [
          point.x + tangent.z * reach,
          groundAt(point.x, point.z) + 0.02 + up * (0.55 + 0.45 * end) * (end > 0 ? 1 : 0),
          point.z - tangent.x * reach,
        ];
      }),
    );
  }
  mesh.add(rings, false);
  return Array.from({ length: 9 }, (_, i) => curve.getPointAt(i / 8));
}

const VASE = [
  [0.02, 0],
  [0.74, 0],
  [0.74, 0.1],
  [0.5, 0.24],
  [0.36, 0.5],
  [0.38, 0.72],
  [0.8, 1.05],
  [1.16, 1.45],
  [1.2, 1.75],
  [1.02, 2.1],
  [0.68, 2.42],
  [0.55, 2.62],
  [0.58, 2.8],
  [0.78, 2.98],
  [0.72, 3.04],
  [0.5, 2.96],
  [0.02, 2.94],
] as const;

export function addVase(mesh: SoftMesh, [x, z, y]: [number, number, number], scale = 1): void {
  mesh.add(
    VASE.map(([radius, height]) =>
      Array.from({ length: 28 }, (_, i): [number, number, number] => [
        x + scale * radius * Math.cos((i * Math.PI) / 14),
        y + height * scale,
        z + scale * radius * Math.sin((i * Math.PI) / 14),
      ]),
    ),
    true,
  );
}

type Profile = readonly (readonly [number, number])[];
const CAR_LENGTH = 4.45;
const BONNET: Profile = [
  [0, 0.02],
  [0.02, 0.42],
  [0.25, 0.56],
  [1.2, 0.74],
  [2.6, 0.84],
  [3.9, 0.84],
  [4.4, 0.66],
  [4.45, 0.02],
];
const CABIN: Profile = [
  [0.95, 0.0],
  [1.3, 0.8],
  [1.95, 1.24],
  [2.5, 1.29],
  [3.1, 1.16],
  [4, 0.84],
  [4.2, 0],
];
const WIDTH: Profile = [
  [0, 0.72],
  [0.2, 0.84],
  [0.9, 0.92],
  [3.4, 0.94],
  [4.2, 0.86],
  [4.45, 0.7],
];
const ACROSS = [-1, ...Array.from({ length: 37 }, (_, i) => Math.sin(((i / 18 - 1) * Math.PI) / 2)), 1];

/** Smooth step between the values of a profile */
function valueAt(profile: Profile, along: number): number {
  for (let i = 1; i < profile.length; i++) {
    const [before, after] = [profile[i - 1] ?? [0, 0], profile[i] ?? [0, 0]];
    if (along <= after[0]) {
      let share = Math.max(0, (along - before[0]) / (after[0] - before[0]));
      share = share * share * (3 - 2 * share);
      return before[1] + (after[1] - before[1]) * share;
    }
  }
  return profile.at(-1)?.[1] ?? 0;
}

function carCorner(
  across: number,
  j: number,
  [width, bonnet, cabin]: [number, number, number],
): [number, number] {
  const side = Math.abs(across);
  let height = bonnet * (1 - side ** 7 * 0.3);
  const roof = cabin * (side < 0.8 ? (1 - (side / 0.8) ** 4) ** 0.5 : 0);
  height = Math.max(height, roof);
  let reach = width * across * (1 - (height > bonnet ? 0.0 : 0));
  if (j === 0 || j === ACROSS.length - 1) {
    height = 0;
    reach *= 1.12;
  } else if (side === 1) height = bonnet * 0.55;
  return [height, reach];
}

/** Sports car under rubber: lengthwise profile for bonnet and cabin, rounded across */
export function addCar(mesh: SoftMesh, groundAt: GroundAt, [x, z, turn]: [number, number, number]): void {
  const [cosine, sine] = [Math.cos(turn), Math.sin(turn)];
  const ground = groundAt(x, z);
  const rings: Ring[] = [];
  for (let i = 0; i <= 56; i++) {
    const along = CAR_LENGTH * (0.5 - 0.5 * Math.cos((Math.PI * i) / 56));
    const section: [number, number, number] = [
      valueAt(WIDTH, along),
      valueAt(BONNET, along),
      valueAt(CABIN, along),
    ];
    rings.push(
      ACROSS.map((across, j) => {
        const [height, reach] = carCorner(across, j, section);
        const forward = along - CAR_LENGTH / 2;
        return [
          x + forward * sine + reach * cosine,
          ground + 0.02 + height,
          z - forward * cosine + reach * sine,
        ];
      }),
    );
  }
  mesh.add(rings, false);
}
