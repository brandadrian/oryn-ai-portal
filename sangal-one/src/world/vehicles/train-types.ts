import type {
  CanvasTexture,
  Group,
  InstancedMesh,
  Material,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  Vector3,
} from 'three';
import type { Track } from '../../domain/transit/track';
import type { BodyBuilder } from './train-model';
import type { TangoCar } from './tango-model';

/** A vehicle record of the road traffic: one piece of the train counts as a vehicle */
export interface TrainVehicle {
  type: Record<string, unknown> & { hl: number; name?: string };
  group: Group;
  x: number;
  z: number;
  a: number;
  v: number;
  y: number | null;
  ai: unknown;
  left: number;
  rail: TrainModel;
  front?: TrainVehicle;
  hidden?: boolean;
  line?: {
    L: { colour: string; stops: unknown };
    ref: string;
    dest: string;
    s: number;
    wait: number;
    served: unknown;
  };
}

/** What a model needs to know about the run it shows */
export interface ModelRun {
  dir: number;
  s: number;
  v: number;
  ref: string;
  dest: string;
  colour: string;
  stops: unknown;
  unit: number;
  model: TrainModel | null;
}

export interface TrainCarMesh {
  part: number;
  g: Group;
  body: Mesh;
  glass: Mesh;
  text: Mesh;
  doors: Mesh[] | null;
  ve: TrainVehicle;
  /** Stands in for body and glass once it is loaded */
  model?: TangoCar;
  isYellow?: boolean;
}

export interface TrainModel {
  sign: MeshBasicMaterial;
  root: Group;
  run: ModelRun | null;
  inFleet: boolean;
  cars: TrainCarMesh[];
  lead: TrainVehicle;
  folds: InstancedMesh;
  open?: boolean;
}

/** What the train meshes are made with; the game hands these in */
export interface TrainKit {
  scene: Object3D;
  tracks: readonly Track[];
  bodywork: () => BodyBuilder;
  paintwork: Material;
  /** A canvas texture of 1024 by 512 whose canvas is kept */
  signTexture: () => CanvasTexture;
  shadow: (parent: Object3D, width: number, depth: number) => void;
  detailed: boolean;
  lamp: number;
  cameraPosition: Vector3;
  unitNames: readonly string[];
  /** The text for the name of the unit */
  rideText: (run: ModelRun) => string;
  vehicleType: Record<string, unknown>;
  driverAi: unknown;
  /** Loads the model of a look, null if a file is missing */
  loadModel?: (look: string) => Promise<Object3D | null>;
  /** Puts people on the seats of a model that stands in its group */
  seatPeople?: (model: Object3D) => void;
  /** Whether models may be fetched now, not before the game has started */
  mayLoad?: () => boolean;
}
