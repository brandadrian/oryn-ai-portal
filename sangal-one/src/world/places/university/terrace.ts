import { ConeGeometry } from 'three';
import type { UniversityContent } from '../../../content/schemas/university';
import { createRandomFor, type Random } from '../../../shared/random';
import { addBowlTree } from './art';
import { campusAt, CAMPUS_TURN, drawBlock, TERRACE_TOP, type CampusArea } from './campus';
import { addInstances } from './instances';
import type { UniversitySite } from './university-site';

/** Parapet along the edge of the terrace, open at the stairs */
export const PARAPETS: readonly CampusArea[] = [
  [-29, 3.2, 16.6, 17.1],
  [7.4, 18.4, 16.6, 17.1],
  [18.4, 18.9, 10.4, 17.1],
];
export const PLANTERS: readonly CampusArea[] = [
  [-25, -19, 17.1, 18],
  [-14, -8, 17.1, 18],
  [-3, 2.6, 17.1, 18],
  [8.5, 14, 17.1, 18],
];
export const POND: CampusArea = [0.5, 8.8, -7.4, -0.6];
const PLANT_COLORS = [0x3f6a2c, 0x4f7d34, 0x6a8f3c, 0xb9566a];

/** Against the park the parapet stands in the slope as a retaining wall */
function drawParapets({ faces, materials, tools }: UniversitySite): void {
  for (const [u0, u1, v0, v1] of PARAPETS) {
    const lowest = Math.min(
      ...(
        [
          [u0, v1 + 1.5],
          [u1, v1 + 1.5],
          [(u0 + u1) / 2, v1 + 1.5],
        ] as const
      ).map(([along, away]) => tools.groundAt(...campusAt(along, away))),
    );
    const bottom = Math.min(lowest, TERRACE_TOP) - 1;
    drawBlock(faces, [u0, u1, v0, v1], [bottom, TERRACE_TOP + 0.95], { material: materials.concrete });
  }
}

function drawPlants({ batch, tools }: UniversitySite, along: number, random: Random): void {
  const [x, z] = campusAt(along, 17.55);
  batch.part('part', [x, TERRACE_TOP + 0.5, z], [0.4, 0.06, 0.6], [CAMPUS_TURN, 0], 0x5b4a38);
  for (let plant = 0; plant < 2; plant++) {
    const dx = random() - 0.5;
    const height = TERRACE_TOP + 0.62 + random() * 0.2 - tools.groundAt(x, z);
    const dz = random() - 0.5;
    const color = PLANT_COLORS[Math.floor(random() * 3.4)] ?? 0;
    batch.box([x + dx * 0.3, height, z + dz * 0.3], [0.5, 0.45, 0.5], color, random() * 6, tools.shapes.leaf);
  }
}

function drawPlanters(site: UniversitySite): void {
  const random = createRandomFor(4711);
  for (const planter of PLANTERS) {
    drawBlock(site.faces, planter, [TERRACE_TOP - 3.5, TERRACE_TOP + 0.5], {
      material: site.materials.concrete,
    });
    for (let along = planter[0] + 0.3; along < planter[1]; along += 0.45) drawPlants(site, along, random);
  }
}

/** Cubes of concrete to sit on */
function drawCubes(
  { faces, materials, tools, tile }: UniversitySite,
  cubes: UniversityContent['cubes'],
): void {
  for (const [along, away] of cubes) {
    const [x, z] = campusAt(along, away);
    const y = tools.groundAt(x, z);
    drawBlock(faces, [along - 0.4, along + 0.4, away - 0.4, away + 0.4], [y - 0.1, y + 0.48], {
      material: materials.concrete,
    });
    tile.trunks.push([x, z, 0.45]);
  }
}

/** Pond in the niche with a rim of concrete, beside it the tree of bowls on its plinth */
function drawPond({ batch, faces, materials, tile, group }: UniversitySite): void {
  const [left, right, front, back] = POND;
  const rims: readonly CampusArea[] = [
    [left - 0.4, right + 0.4, front - 0.4, front],
    [left - 0.4, right + 0.4, back, back + 0.4],
    [left - 0.4, left, front, back],
    [right, right + 0.4, front, back],
  ];
  for (const rim of rims)
    drawBlock(faces, rim, [TERRACE_TOP - 0.3, TERRACE_TOP + 0.38], { material: materials.concrete });
  const water = (
    [
      [left, back],
      [right, back],
      [right, front],
      [left, front],
    ] as const
  )
    .map(([along, away]) => campusAt(along, away))
    .map(([x, z]) => [x, TERRACE_TOP + 0.22, z] as [number, number, number]);
  const [first, second, third, fourth] = water;
  if (first && second && third && fourth) batch.quad(materials.water, [first, second, third, fourth], 2, 2);
  for (const [along, away, half, height] of [
    [4.6, 1, 0.55, 0.75],
    [3.2, 0.6, 0.5, 0.4],
    [6, 1.5, 0.5, 0.45],
    [2.5, 2, 0.45, 0.45],
  ] as const)
    drawBlock(
      faces,
      [along - half, along + half, away - half, away + half],
      [TERRACE_TOP - 0.1, TERRACE_TOP + height],
      {
        material: materials.concrete,
      },
    );
  const [x, z] = campusAt(4.6, 1);
  addBowlTree(group, materials.bronze, [x, TERRACE_TOP + 0.75, z]);
  tile.trunks.push([x, z, 0.8]);
}

/** Sculptures of eleven wing-like bodies on the lawn */
function drawWings(site: UniversitySite, wings: UniversityContent['wings']): void {
  const { materials, tools, tile, group } = site;
  addInstances(
    group,
    { geometry: site.wing, material: materials.stone },
    wings.map(([along, away, width, height, turn, tilt]) => {
      const [x, z] = campusAt(along, away);
      tile.trunks.push([x, z, 0.75]);
      return {
        at: [x, tools.groundAt(x, z) + height * 0.36, z] as const,
        turn: [tilt, turn, tilt * 0.6] as const,
        size: [width, height, 1.5] as const,
      };
    }),
  );
}

/** Glass pyramids on the roof of the main building */
function drawRoofPyramids(
  { batch, tools }: UniversitySite,
  pyramids: UniversityContent['roofPyramids'],
): void {
  const pyramid = new ConeGeometry(0.7071, 1, 4, 1).rotateY(Math.PI / 4);
  for (const [x, z, width] of pyramids) {
    const ground = tools.groundAt(x, z);
    batch.box([x, 87.5 - ground, z], [width + 0.3, 0.7, width + 0.3], 0xd8dbda, CAMPUS_TURN);
    batch.box(
      [x, 87.85 + width * 0.25 - ground, z],
      [width, width * 0.5, width],
      0x9fc4cc,
      CAMPUS_TURN,
      pyramid,
    );
  }
}

export function drawTerrace(site: UniversitySite, content: UniversityContent): void {
  drawParapets(site);
  drawPlanters(site);
  drawCubes(site, content.cubes);
  drawPond(site);
  drawWings(site, content.wings);
  drawRoofPyramids(site, content.roofPyramids);
}
