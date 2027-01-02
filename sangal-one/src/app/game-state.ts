// State of the running game that several parts change. Nothing is there until the part that owns it is set up
import type { BufferGeometry, Material } from 'three';
import type { CityBatch, Triangles } from '../world/building-kit/city-batch';
import type { RoadVehicle } from './traffic/road-vehicle';
import type { Copy } from '../world/rendering/meshes';

type HeightAt<Nothing = never> = (x: number, z: number) => number | Nothing;
/** Seconds since the last picture */
type Step = (dt: number) => void;

export interface GameState {
  /** Place, direction and speed of the player */
  x: number;
  z: number;
  a: number;
  v: number;
  pitch: number;
  /** Sliding sideways and the steering wheel of the vehicle */
  slide: number;
  steerNow: number;
  /** Is the player driving, and in which vehicle does the player sit */
  drive: boolean;
  ride: RoadVehicle | null;
  passenger: RoadVehicle | null;
  busInside: boolean;
  /** Place and direction of the camera while driving */
  cx: number;
  cz: number;
  ca: number;
  camDistance: number;
  camHeading: number;
  /** Look to the side from the vehicle */
  carLook: number;
  /** Keys that are held down */
  keys: Record<string, boolean | number>;
  /** Next stop of the tour, and whether the player walks without it */
  idx: number;
  exploring: boolean;
  guideOpened: boolean;
  /** When the displays, the districts and the people were updated last */
  lastUI: number;
  districtNext: number;
  walkLast: number;
  /** Where the shadows were drawn last */
  sx: number;
  sz: number;
  /** What is drawn now is collected here, see world/building-kit/city-batch.ts */
  batch: CityBatch;
  readonly groups: Map<Material, Triangles>;
  readonly batches: Map<BufferGeometry, Copy[]>;
  /** Some places replace these functions to change the ground or to block the way */
  ground: HeightAt;
  districtGround: HeightAt<null>;
  districtSolid: (x: number, z: number) => boolean;
  heroStep: Step;
  /** Riding on a bus */
  boardBus: (bus: RoadVehicle) => void;
  askOff: () => void;
  rideAlong: Step;
  secondRide: () => unknown;
  insideCamera: (dt: number) => void;
  busHelp: () => string;
  /** Labels the buttons for getting in and for the second way to ride */
  busButtons: (enter: HTMLElement, second: HTMLElement) => void;
}

/** All names are listed, because the browser tests offer them as global variables. */
export const createGameState = (): GameState =>
  ({
    x: undefined,
    z: undefined,
    a: undefined,
    v: undefined,
    pitch: undefined,
    slide: undefined,
    steerNow: undefined,
    drive: undefined,
    ride: undefined,
    passenger: undefined,
    busInside: undefined,
    cx: undefined,
    cz: undefined,
    ca: undefined,
    camDistance: undefined,
    camHeading: undefined,
    carLook: undefined,
    keys: undefined,
    idx: undefined,
    exploring: undefined,
    guideOpened: undefined,
    lastUI: undefined,
    districtNext: undefined,
    walkLast: undefined,
    sx: undefined,
    sz: undefined,
    batch: undefined,
    get groups() {
      return (this as Partial<GameState>).batch?.faces;
    },
    get batches() {
      return (this as Partial<GameState>).batch?.boxes;
    },
    ground: undefined,
    districtGround: undefined,
    districtSolid: undefined,
    heroStep: undefined,
    boardBus: undefined,
    askOff: undefined,
    rideAlong: undefined,
    secondRide: undefined,
    insideCamera: undefined,
    busHelp: undefined,
    busButtons: undefined,
  }) as unknown as GameState;
