// The shapes a scooter is made of: boxes, balls, tubes, side profiles, mudguards, lettering and wheels
import * as THREE from 'three';
import {
  addSingleTube,
  createBuilder,
  FIELD,
  placement,
  RIM_SHARE,
  SPOKES,
  TYRE_THICKNESS,
  TYRE_WIDTH,
  type Kit,
  type Livery,
  type Model,
  type Part,
  type ScooterShapes,
  type Triple,
} from './scooter-model';

type Shaped = Part & { color: THREE.ColorRepresentation };
type Wheel = Model['frontWheel'];

function addBox({ builder, shapes }: Kit, part: Shaped): void {
  const turn = ('turn' in part ? part.turn : 0) ?? 0;
  const tilt = ('tilt' in part ? part.tilt : 0) ?? 0;
  const at = part.at ?? [0, 0, 0];
  builder.addGeometry(shapes.box, part.color, placement(at, part.size ?? [], [tilt, turn, 0]));
  if (part.mirrored) {
    const [x, y, z] = at;
    builder.addGeometry(shapes.box, part.color, placement([-x, y, z], part.size ?? [], [tilt, -turn, 0]));
  }
}

function addBall({ builder, shapes }: Kit, part: Shaped): void {
  builder.addGeometry(shapes.ball, part.color, placement(part.at ?? [0, 0, 0], part.size ?? []));
}

function addTube(kit: Kit, part: Shaped): void {
  const from = ('from' in part ? part.from : undefined) ?? [0, 0, 0];
  const to = ('to' in part ? part.to : undefined) ?? [0, 0, 0];
  const radius = ('radius' in part ? part.radius : 0) ?? 0;
  addSingleTube(kit, from, to, radius, part.color);
  if (part.mirrored)
    addSingleTube(kit, [-from[0], from[1], from[2]], [-to[0], to[1], to[2]], radius, part.color);
}

/** Side view outline [z, y], extruded to both sides */
function addProfile({ builder }: Kit, part: Shaped): void {
  const outline = ('outline' in part ? part.outline : undefined) ?? [];
  const halfWidth = ('halfWidth' in part ? part.halfWidth : 0) ?? 0;
  const contour = outline.map(([z, y]) => new THREE.Vector2(z, y));
  for (const triangle of THREE.ShapeUtils.triangulateShape(contour, []))
    for (const x of [-halfWidth, halfWidth])
      builder.addTriangle(
        part.color,
        triangle.map((i): Triple => [x, outline[i]?.[1] ?? 0, outline[i]?.[0] ?? 0]),
      );
  outline.forEach(([z, y], i) => {
    const [nextZ, nextY] = outline[(i + 1) % outline.length] ?? [z, y];
    builder.addQuad(part.color, [
      [-halfWidth, y, z],
      [halfWidth, y, z],
      [halfWidth, nextY, nextZ],
      [-halfWidth, nextY, nextZ],
    ]);
  });
}

/** Angle 0 points to the back of the scooter, a quarter turn points up */
function addMudguard({ builder, shapes }: Kit, part: Shaped): void {
  const radius = ('radius' in part ? part.radius : 0) ?? 0;
  const width = ('width' in part ? part.width : 0) ?? 0;
  const start = ('start' in part ? part.start : 0) ?? 0;
  const sweep = ('sweep' in part ? part.sweep : 0) ?? 0;
  const arc = new THREE.CylinderGeometry(1, 1, 1, shapes.tubeSides, 1, true, start, sweep);
  builder.addGeometry(
    arc,
    part.color,
    placement(part.at ?? [0, 0, 0], [radius, width, radius], [0, 0, Math.PI / 2]),
  );
}

/** Corners of the lettering field on the picture */
function fieldUvs(field: number): [number, number][] {
  const margin = 0.02;
  const left = (field % FIELD.columns) / FIELD.columns + margin;
  const right = left + 1 / FIELD.columns - margin * 2;
  const bottom = 1 - (Math.floor(field / FIELD.columns) + 1) / FIELD.rows + margin;
  const top = bottom + 1 / FIELD.rows - margin * 2;
  return [
    [left, bottom],
    [right, bottom],
    [right, top],
    [left, top],
  ];
}

/** The name reads from bottom to top on both sides, as on the real scooters */
function addLettering({ builder }: Kit, part: Shaped, liveryIndex: number): void {
  const field =
    ('background' in part ? part.background : undefined) === 'battery' ? FIELD.battery : liveryIndex;
  const [x, y, z] = part.at ?? [0, 0, 0];
  const [length = 0, height = 0] = part.size ?? [];
  const tilt = ('tilt' in part ? part.tilt : 0) ?? 0;
  for (const side of [-1, 1]) {
    const corner = (along: number, across: number): Triple => [
      side * x,
      y + along * Math.cos(tilt) - across * Math.sin(tilt) * side,
      z + along * Math.sin(tilt) + across * Math.cos(tilt) * side,
    ];
    builder.addQuad(
      '#ffffff',
      [
        corner(-length / 2, -height / 2),
        corner(length / 2, -height / 2),
        corner(length / 2, height / 2),
        corner(-length / 2, height / 2),
      ],
      fieldUvs(field),
    );
  }
}

const PART_SHAPES: Record<Part['shape'], (kit: Kit, part: Shaped, liveryIndex: number) => void> = {
  box: addBox,
  ball: addBall,
  tube: addTube,
  profile: addProfile,
  mudguard: addMudguard,
  lettering: addLettering,
};

function addParts(
  kit: Kit,
  parts: readonly Part[],
  livery: Livery,
  liveryIndex: number,
  isDetailed: boolean,
): void {
  const paints: Record<string, unknown> = livery;
  const colorOf = (name = '') => {
    const paint = paints[name];
    return typeof paint === 'string' && paint ? paint : name;
  };
  for (const part of parts) {
    if ('onlyDetailed' in part && part.onlyDetailed && !isDetailed) continue;
    const color = colorOf(part.color);
    PART_SHAPES[part.shape](kit, { ...part, color }, liveryIndex);
  }
}

function addWheel(kit: Kit, { radius, y, z }: Wheel, rimColor: string, colors: Model['wheelColors']): void {
  const { builder, shapes } = kit;
  const outer = radius / (1 + TYRE_THICKNESS);
  const sideways: Triple = [0, Math.PI / 2, 0];
  builder.addGeometry(shapes.tyre, colors.tyre, placement([0, y, z], [outer, outer, TYRE_WIDTH], sideways));
  builder.addGeometry(
    shapes.rim,
    rimColor,
    placement([0, y, z], [radius * RIM_SHARE, radius * RIM_SHARE, TYRE_WIDTH * 1.1], sideways),
  );
  addSingleTube(kit, [-0.037, y, z], [0.037, y, z], 0.031, colors.hub);
  for (let i = 0; i < SPOKES; i++) {
    const angle = (i / SPOKES) * Math.PI * 2;
    const middle = radius * 0.34;
    const position = [0, y + Math.cos(angle) * middle, z + Math.sin(angle) * middle];
    builder.addGeometry(
      shapes.box,
      rimColor,
      placement(position, [0.026, radius * 0.56, 0.024], [angle, 0, 0]),
    );
  }
}

export interface ScooterGeometries {
  parked: THREE.BufferGeometry;
  body: THREE.BufferGeometry;
  fork: THREE.BufferGeometry;
  frontWheel: THREE.BufferGeometry;
  rearWheel: THREE.BufferGeometry;
}

export function createGeometries(
  model: Model,
  livery: Livery,
  index: number,
  shapes: ScooterShapes,
  isDetailed: boolean,
): ScooterGeometries {
  const build = (addAll: (kit: Kit) => void) => {
    const kit = { builder: createBuilder(), shapes };
    addAll(kit);
    return kit.builder.finish();
  };
  const parts = (kit: Kit, list: readonly Part[]) => {
    addParts(kit, list, livery, index, isDetailed);
  };
  const atOrigin = (wheel: Wheel) => ({ ...wheel, y: 0, z: 0 });
  const [pivotX, pivotY, pivotZ] = model.steeringPivot;
  const fork = build((kit) => {
    parts(kit, model.fork);
  });
  return {
    parked: build((kit) => {
      parts(kit, [...model.body, ...model.fork, ...model.stand]);
      addWheel(kit, model.frontWheel, livery.rim, model.wheelColors);
      addWheel(kit, model.rearWheel, livery.rim, model.wheelColors);
    }),
    body: build((kit) => {
      parts(kit, model.body);
    }),
    fork: fork.translate(-pivotX, -pivotY, -pivotZ),
    frontWheel: build((kit) => {
      addWheel(kit, atOrigin(model.frontWheel), livery.rim, model.wheelColors);
    }),
    rearWheel: build((kit) => {
      addWheel(kit, atOrigin(model.rearWheel), livery.rim, model.wheelColors);
    }),
  };
}
