import {
  CylinderGeometry,
  DoubleSide,
  MeshStandardMaterial,
  type BufferGeometry,
  type CanvasTexture,
  type Material,
} from 'three';
import type { BodyLook, PartList, UpperBodyPose } from './figure-kit';
import type { PosedFigure } from './figure-builder';
import type { StandShapes } from './bratwurst-stand';

type Context = CanvasRenderingContext2D;
type Point = [number, number];
type Fill = (x: number, y: number, width: number, height: number, style: string | CanvasGradient) => void;
const { sin, cos } = Math;

export type TrudiFigure = PosedFigure & { yaw: number };

/** What Wurst-Trudi is built from and how she is put into the game. */
export interface TrudiTools {
  kit: {
    parts: () => PartList;
    body: (look: BodyLook) => PosedFigure;
    bend: (figure: PosedFigure, goal: UpperBodyPose, seconds: number, rate?: number) => void;
    turnTo: (figure: TrudiFigure, yaw: number, seconds: number, rate?: number) => void;
  };
  shapes: StandShapes;
  /** The plain face shape that all figures share. */
  face: BufferGeometry;
  paint: (width: number, height: number, paint: (context: Context, fill: Fill) => void) => CanvasTexture;
  groundAt: (x: number, z: number) => number;
  /** Distance from the player to a place. */
  playerDistance: (x: number, z: number) => number;
}

export interface Trudi {
  figure: TrudiFigure;
  update(
    position: { x: number; z: number },
    facing: number,
    state: string,
    speed: number,
    seconds: number,
  ): void;
}

const COLOURS = {
  dress: 0x6b4f8a,
  apron: 0xf3efe6,
  skin: 0xe0ab8e,
  hair: 0xd9d6d1,
  shoe: 0x3b2c2a,
  stocking: 0x8d6f58,
  bag: 0x5b2f26,
  brass: 0xd8b04a,
  pearl: 0xf2e3b2,
};
const DRESS_FLOWERS = [0xf3d4e4, 0xf0c14a, 0xffffff];
const RUN_SPEED = 3;
const VISIBLE_DISTANCE = 90;
const POSES: Record<string, (swing: number, stride: number) => UpperBodyPose> = {
  // One hand turns the sausages, the other one tells the story
  selling: (swing: number): UpperBodyPose => [
    [-0.95 + 0.1 * sin(swing * 0.25), 0.1, -0.45 + 0.18 * sin(swing * 0.32), 0],
    [-1.15 + 0.3 * sin(swing * 0.11), 0.35 + 0.25 * sin(swing * 0.17), -0.9 + 0.3 * sin(swing * 0.14), 0],
    [0.16, 0.2 * sin(swing * 0.06)],
  ],
  waiting: (swing: number): UpperBodyPose => [
    [-0.25, 0.12, -1.1, 0],
    [-0.3, 0.08, -0.9, 0],
    [0, 0.2 * sin(swing * 0.06)],
  ],
  // The handbag goes round above the head
  angry: (swing: number, stride: number): UpperBodyPose => [
    [-2.3 + 0.55 * sin(swing), 0.25, -0.5 + 0.4 * sin(swing + 0.7), 0],
    [-0.9 + 0.5 * sin(stride), 0.2, -1.5, 0],
    [0.05 * sin(swing), 0],
  ],
  // Hands on the knees, out of breath
  exhausted: (swing: number): UpperBodyPose => [
    [-0.75, 0.1, -0.3, 0],
    [-0.75, 0.1, -0.3, 0],
    [0.35 + 0.08 * sin(swing * 0.67), 0],
  ],
};
const MOOD_OF_STATE: Record<string, string> = {
  selling: 'selling',
  notice: 'angry',
  chase: 'angry',
  exhausted: 'exhausted',
  walkHome: 'waiting',
};

function paintFace(pen: Context, fill: Fill) {
  const line = (width: number, colour: string, from: Point, control: Point, to: Point) => {
    pen.lineWidth = width;
    pen.strokeStyle = colour;
    pen.beginPath();
    pen.moveTo(...from);
    pen.quadraticCurveTo(...control, ...to);
    pen.stroke();
  };
  const oval = (colour: string, x: number, y: number, width: number, height: number) => {
    pen.fillStyle = colour;
    pen.beginPath();
    pen.ellipse(x, y, width, height, 0, 0, 7);
    pen.fill();
  };
  fill(0, 0, 256, 256, '#e8b99b');
  for (const side of [-1, 1]) {
    const eyeX = 128 + side * 38;
    oval('#f0a58c66', 128 + side * 52, 152, 22, 22);
    oval('#ffffff', eyeX, 112, 15, 10);
    oval('#4d6a78', eyeX - side * 2, 112, 7.5, 7.5);
    oval('#111111', eyeX - side * 2, 112, 3.6, 3.6);
    line(7, '#c9c4bd', [eyeX - side * 20, 97], [eyeX, 84], [eyeX + side * 22, 86]);
    line(2, '#b98468', [eyeX + side * 20, 116], [eyeX + side * 30, 114], [eyeX + side * 33, 106]);
    line(2.5, '#b98468', [128 + side * 22, 146], [128 + side * 44, 160], [128 + side * 38, 186]);
    pen.strokeStyle = '#7a5a2e';
    pen.lineWidth = 4;
    pen.beginPath();
    pen.arc(eyeX, 113, 21, 0, 7);
    pen.stroke();
  }
  line(4, '#7a5a2e', [112, 110], [128, 104], [144, 110]);
  for (const y of [52, 62]) line(2, '#c8967a', [90, y], [128, y - 6], [166, y]);
  oval('#b5493f', 128, 188, 19, 9);
  oval('#6d2420', 128, 189, 13, 5);
}

function createFace(tools: TrudiTools) {
  const geometry = tools.face.clone();
  const { uv, position } = geometry.attributes;
  if (!uv || !position) return [geometry, new MeshStandardMaterial()] as [BufferGeometry, Material];
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, 0.5 + position.getX(i) * 0.94, 0.5 + position.getY(i) * 0.98);
  return [
    geometry,
    new MeshStandardMaterial({ map: tools.paint(256, 256, paintFace), color: 0xffffff, side: DoubleSide }),
  ] as [BufferGeometry, Material];
}

function dressFlowers(torso: PartList, shapes: StandShapes) {
  for (let i = 0; i < 46; i++) {
    const turn = i * 2.4;
    const height = 0.44 + (i % 12) * 0.075;
    const onSkirt = height < 0.95;
    const width = onSkirt ? 0.255 - 0.05 * (height - 0.44) : 0.21;
    const depth = onSkirt ? 0.225 - 0.05 * (height - 0.44) : 0.175;
    torso.add(
      shapes.ball,
      DRESS_FLOWERS[i % DRESS_FLOWERS.length] ?? 0,
      sin(turn) * width,
      height,
      cos(turn) * depth,
      0.03,
      0.03,
      0.03,
    );
  }
}

function createFigure(tools: TrudiTools): TrudiFigure {
  const { shapes } = tools;
  const { parts, body } = tools.kit;
  const figure = body({
    coat: COLOURS.dress,
    pants: COLOURS.stocking,
    skin: COLOURS.skin,
    shoe: COLOURS.shoe,
    wide: 1.24,
    face: createFace(tools),
    torso(torso: PartList) {
      torso.add(new CylinderGeometry(0.42, 0.56, 1, 18), COLOURS.dress, 0, 0.68, 0, 0.46, 0.56, 0.4);
      torso.add(shapes.cube, COLOURS.apron, 0, 0.84, 0.19, 0.3, 0.42, 0.02, -0.06);
      torso.add(shapes.cube, COLOURS.apron, 0, 1.16, 0.172, 0.24, 0.26, 0.014);
      torso.add(shapes.rod, 0xffffff, 0, 1.43, 0, 0.22, 0.035, 0.2);
      dressFlowers(torso, shapes);
    },
    head(head: PartList) {
      head.add(shapes.ball, COLOURS.hair, 0, 0.215, -0.012, 0.236, 0.15, 0.25);
      head.add(shapes.ball, COLOURS.hair, 0, 0.14, -0.055, 0.23, 0.21, 0.18);
      head.add(shapes.ball, COLOURS.hair, 0, 0.3, -0.05, 0.115, 0.1, 0.115);
      for (const side of [-1, 1])
        head.add(shapes.ball, COLOURS.pearl, side * 0.112, 0.07, 0.02, 0.018, 0.018, 0.018);
    },
    fore(forearm: PartList) {
      forearm.add(shapes.rod, COLOURS.skin, 0, -0.15, 0, 0.088, 0.22, 0.1);
    },
  });
  parts()
    .add(shapes.cube, COLOURS.bag, 0, -0.5, 0.02, 0.07, 0.17, 0.24)
    .add(shapes.cube, COLOURS.brass, 0, -0.43, 0.145, 0.03, 0.03, 0.012)
    .bar(COLOURS.bag, [0, -0.42, -0.07], [0, -0.3, 0.01], 0.018)
    .bar(COLOURS.bag, [0, -0.42, 0.1], [0, -0.3, 0.02], 0.018)
    .mesh((figure.arms[0] ?? figure.arms[1])?.elbow ?? figure.group);
  return Object.assign(figure, { yaw: 0 });
}

function moveLegs(figure: TrudiFigure, stride: number, speed: number) {
  const effort = Math.min(1, speed / 2);
  const running = speed > RUN_SPEED;
  for (const { hip, knee, s: side } of figure.legs) {
    hip.rotation.x = (running ? 0.75 : 0.42) * effort * side * sin(stride) - 0.08 * effort;
    knee.rotation.x = (running ? 1.1 : 0.5) * effort * Math.max(0, side * cos(stride));
  }
  return effort;
}

function poseFor(mood: string, swing: number, stride: number): UpperBodyPose {
  const pose = POSES[mood] ?? POSES.waiting;
  return pose
    ? pose(swing, stride)
    : [
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0],
      ];
}

/** Creates Wurst-Trudi: her figure and her movements at the grill and while chasing. */
export function createTrudi(tools: TrudiTools): Trudi {
  const figure = createFigure(tools);
  let stride = 0;
  let swing = 0;
  return {
    figure,
    update(position, facing, state, speed, dt) {
      const mood = MOOD_OF_STATE[state] ?? 'waiting';
      swing += dt * 9;
      stride += speed * dt * (speed > RUN_SPEED ? 2.3 : 3);
      tools.kit.turnTo(figure, facing, dt, 12);
      const effort = moveLegs(figure, stride, speed);
      tools.kit.bend(figure, poseFor(mood, swing, stride), dt, 10);
      figure.group.rotation.x = mood === 'exhausted' ? 0.28 : 0;
      figure.group.visible = tools.playerDistance(position.x, position.z) < VISIBLE_DISTANCE;
      figure.group.position.set(
        position.x,
        tools.groundAt(position.x, position.z) + 0.03 * effort * Math.abs(cos(stride)),
        position.z,
      );
    },
  };
}
