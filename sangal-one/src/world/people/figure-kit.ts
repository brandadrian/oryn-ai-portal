import type { BufferGeometry, Group, Material, Mesh, Object3D, Vector3 } from 'three';

type Numbers3 = readonly [number, number, number];

/** Collects coloured shapes and merges them into one mesh. */
export interface PartList {
  add(
    shape: BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    turnX?: number,
    turnY?: number,
    turnZ?: number,
  ): PartList;
  bar(
    color: number,
    from: Numbers3,
    to: Numbers3,
    width: number,
    depth?: number,
    shape?: BufferGeometry,
  ): PartList;
  mesh(parent: Object3D): Mesh;
}

export interface BodyLook {
  coat: number;
  pants: number;
  skin: number;
  shoe: number;
  sole?: number;
  wide?: number;
  face: [BufferGeometry, Material];
  torso?: (torso: PartList) => void;
  arm?: (upper: PartList) => void;
  fore?: (forearm: PartList) => void;
  head: (head: PartList) => void;
}

/** Shoulder forwards, shoulder sideways, elbow forwards, elbow sideways. */
export type ArmPose = readonly [number, number, number, number];
/** Left arm, right arm, head nodding and turning. */
export type UpperBodyPose = [ArmPose, ArmPose, readonly [number, number]];

export interface Figure {
  group: Group;
  head: Group;
  arms: { arm: Group; elbow: Group; s: number }[];
  legs: { hip: Group; knee: Group; s: number }[];
  /** The pose it is bending towards */
  pose: [number[], number[], number[]];
  /** A stand-in that bubbles and sounds can follow */
  stand: { group: { position: Vector3; readonly visible: boolean } };
}

/** The building kit for people. It still lives in the former scripts and is handed in by the app. */
export interface FigureKit {
  parts: () => PartList;
  body: (look: BodyLook) => Figure;
  bend: (figure: Figure, pose: UpperBodyPose, seconds: number, rate?: number) => void;
  face: [BufferGeometry, Material];
  shapes: { rod: BufferGeometry; ball: BufferGeometry; cube: BufferGeometry };
  addToScene: (object: Object3D) => void;
}

export interface FigurePose {
  x: number;
  y: number;
  z: number;
  direction: number;
  speed: number;
  isTalking: boolean;
  isAngry: boolean;
}

/** A figure that can be sent through the city. */
export interface VisitorFigure {
  readonly figure: Figure;
  update(pose: FigurePose, seconds: number): void;
  setVisible(isVisible: boolean): void;
}
