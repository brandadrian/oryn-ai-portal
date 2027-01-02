// State of the running game that several parts change. Everything is missing until the part that owns it is set up
import type { BufferGeometry, Material } from 'three';
import type { CityBatch, Triangles } from '../world/building-kit/city-batch';
import type { Copy } from '../world/rendering/meshes';

/** Vehicles still belong to the former scripts */
export interface RiddenVehicle {
  x: number;
  z: number;
  a: number;
  y?: number | null;
}

type HeightAt<Nothing = never> = (x: number, z: number) => number | Nothing;
/** Seconds since the last picture */
type Step = (dt: number) => void;

export interface GameState {
  /** Place, direction and speed of the player */
  x: number | undefined;
  z: number | undefined;
  a: number | undefined;
  v: number | undefined;
  pitch: number | undefined;
  /** Sliding sideways and the steering wheel of the vehicle */
  slide: number | undefined;
  steerNow: number | undefined;
  /** Is the player driving, and in which vehicle does the player sit */
  drive: boolean | undefined;
  ride: RiddenVehicle | null | undefined;
  passenger: RiddenVehicle | null | undefined;
  busInside: boolean | undefined;
  /** Place and direction of the camera while driving */
  cx: number | undefined;
  cz: number | undefined;
  ca: number | undefined;
  camDistance: number | undefined;
  camHeading: number | undefined;
  /** Look to the side from the vehicle */
  carLook: number | undefined;
  /** Keys that are held down */
  keys: Record<string, boolean | number> | undefined;
  /** Next stop of the tour, and whether the player walks without it */
  idx: number | undefined;
  exploring: boolean | undefined;
  guideOpened: boolean | undefined;
  /** When the displays, the districts and the people were updated last */
  lastUI: number | undefined;
  districtNext: number | undefined;
  walkLast: number | undefined;
  /** Where the shadows were drawn last */
  sx: number | undefined;
  sz: number | undefined;
  /** What is drawn now is collected here, see world/building-kit/city-batch.ts */
  batch: CityBatch | undefined;
  readonly groups: Map<Material, Triangles> | undefined;
  readonly batches: Map<BufferGeometry, Copy[]> | undefined;
  /** Some places replace these functions to change the ground or to block the way */
  ground: HeightAt | undefined;
  districtGround: HeightAt<null> | undefined;
  districtSolid: ((x: number, z: number) => boolean) | undefined;
  heroStep: Step | undefined;
  /** Riding on a bus */
  boardBus: ((bus: RiddenVehicle) => void) | undefined;
  askOff: (() => void) | undefined;
  rideAlong: Step | undefined;
  secondRide: (() => unknown) | undefined;
  insideCamera: (() => void) | undefined;
  busHelp: (() => string) | undefined;
  busButtons: ((...buttons: unknown[]) => unknown) | undefined;
}

/** All names are listed, because the browser tests offer them as global variables. */
export const createGameState = (): GameState => ({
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
    return this.batch?.faces;
  },
  get batches() {
    return this.batch?.boxes;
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
});
