// SANGAL ONE · Rental scooters: parking places in the whole city, renting and riding while standing.
// A scooter is a vehicle type like the others, so steering, obstacles, bridges and pedestrians come from vehicles.ts.
// All sizes, colours, positions and texts are in scooters.json. The work is done in domain/traffic/scooter-*.ts,
// world/vehicles/*scooter*.ts, audio/scooter-sounds.ts and ui/scooter-help.ts.
import { DoubleSide, MeshStandardMaterial, type BufferGeometry } from 'three';
import type { LevelName } from '../../quality/levels';
import { ScooterSounds } from '../../../audio/scooter-sounds';
import type { DistrictMap } from '../../../domain/city/district-map';
import { isLoaded, type CityTile } from '../../../domain/city/tile';
import { isInBox, isInHole, heightOn, type LevelCell } from '../../../domain/levels/level-map';
import type { ParkingWorld } from '../../../domain/traffic/scooter-parking';
import { createVisitWays, surfaceIn } from '../../../domain/traffic/scooter-ways';
import { pointOf } from '../../../domain/traffic/segment';
import type { VehicleType } from '../../../domain/traffic/vehicle';
import {
  drawScootersOnMap,
  labelScooterButtons,
  scooterHelp,
  type ScooterNearby,
} from '../../../ui/scooter-help';
import {
  RentalScooters,
  type ScooterLooks,
  type ScooterSurroundings,
  type ScooterTile,
} from '../../../world/vehicles/rental-scooters';
import { createParkedScooters, createRiddenScooter } from '../../../world/vehicles/scooter-drawing';
import { createShapes, LETTERING_SIZE, paintLettering } from '../../../world/vehicles/scooter-model';
import { createGeometries } from '../../../world/vehicles/scooter-parts';
import { createRiderPose } from '../../../world/vehicles/scooter-rider';
import { content, data } from '../core/loaded-data';
import { game } from '../core/state';
import { parts } from '../parts';

/** What the other parts ask of the scooters */
interface ScooterPart {
  /** All scooters that stand or ride, for the tests too */
  list: RentalScooters['list'];
  update: () => void;
  /** After the vehicles got their position. False when the player is not on a scooter */
  poseRider: (dt: number) => boolean;
  hum: (isOn: boolean) => void;
  ring: () => void;
  lockSound: (isRented: boolean) => void;
  drawOnMap: (pen: CanvasRenderingContext2D) => void;
}

const DRAW_DISTANCE_M: Record<LevelName, number> = { gut: 170, mittel: 120, niedrig: 75 };
/** The shadow of the hero on foot is put below the ground, as the scooter has its own */
const HIDDEN_Y = -9;

export let rentalScooters: ScooterPart;

const districts = (): DistrictMap => parts.districts.districts;
const inCore = (x: number, z: number): boolean => parts.districts.inCore(x, z);
const keysAround = (x: number, z: number, reach: number): string[] =>
  parts.districts.tilesAround(x, z, reach);
const isPushing = (): boolean => Boolean(parts.input.key('KeyW', 'ArrowUp'));

function tileOf(key: string): CityTile | undefined {
  const tile = districts().tiles.get(key);
  return isLoaded<CityTile>(tile) ? tile : undefined;
}
const tileAt = (x: number, z: number): CityTile | undefined => tileOf(parts.districts.tileKey(x, z));

export function surfaceAt(x: number, z: number): string {
  const tile = inCore(x, z) ? undefined : tileAt(x, z);
  return tile ? surfaceIn(tile, x, z) : '';
}

function isOnBridgeOrUnderpass(x: number, z: number): boolean {
  const level = parts.decks.levelAt(x, z) as LevelCell | null | undefined;
  if (!level) return false;
  return (
    isInHole(level, x, z) ||
    level.strips.some((strip) => heightOn(strip, x, z) !== null) ||
    level.walls.some((wall) => isInBox(wall, x, z))
  );
}

function createParkingGround(type: VehicleType): Omit<ParkingWorld, 'standing' | 'park'> {
  const { parking, tramTracks, liveries } = content.scooters;
  const halfWidths: Record<string, number | undefined> = parking.halfWidths;
  return {
    parking,
    halfLength: type.hl,
    width: type.wid,
    firstLivery: liveries[0]?.share ?? 1,
    gapAt: parts.traffic.gapAt,
    groundAt: (x, z) => game.ground(x, z),
    isOutside: (x, z) => parts.districts.outside(x, z),
    isInOldTown: inCore,
    isOnBridgeOrUnderpass,
    surfaceAt,
    oldTownLanes: parts.traffic.segs
      .filter((lane) => lane.lane && inCore(...pointOf(lane, 0)))
      .flatMap((lane) => Array.from(lane.x, (_x, i) => pointOf(lane, i))),
    visitWays: createVisitWays({
      tramTracks,
      oldTownWays: data,
      isKnownKind: (kind) => !!halfWidths[kind],
      tilesAround: (x, z, reach) => keysAround(x, z, reach).flatMap((key) => tileOf(key) ?? []),
    }),
    dice: (count) => parts.facades.dice(count),
    busStops: content.buses.stops.map(({ name, x, z }) => [name, x, z]),
  };
}

function createLooks(isDetailed: boolean): ScooterLooks {
  const { liveries, model } = content.scooters;
  const scene = parts.renderer.S;
  const shared = { box: parts.renderer.cube as BufferGeometry, ball: parts.shapes.ball };
  const shapes = createShapes(shared, isDetailed);
  const { width, height } = LETTERING_SIZE;
  const material = new MeshStandardMaterial({
    map: parts.renderer.tex(width, height, paintLettering(content.scooters)),
    vertexColors: true,
    side: DoubleSide,
    roughness: 0.5,
    metalness: 0.05,
  });
  const geometries = liveries.map((livery, index) =>
    createGeometries(model, livery, index, shapes, isDetailed),
  );
  const [first] = geometries;
  if (!first) throw new Error('Rental scooters need a livery');
  const shadow = parts.people.blob;
  const parked = createParkedScooters(
    geometries,
    { scooter: material, shadow },
    scene,
    isDetailed ? 140 : 60,
  );
  const ridden = createRiddenScooter(first, material, model, (parent, sizeX, sizeZ) => {
    parts.people.shadow(parent, sizeX, sizeZ);
  });
  scene.add(ridden.group);
  return { geometries, parked, ridden };
}

const createSounds = (): ScooterSounds =>
  new ScooterSounds({
    context: () => parts.sound.audio,
    effects: () => parts.sound.sfxBus,
    isPlaying: () => parts.sound.playing(),
    isPhone: () => parts.sound.phone,
    gainNode: (volume, target) => parts.sound.gainNode(volume, target),
    tone: (target, { wave, frequency, at, duration, volume, envelope }) => {
      parts.sound.tone(target, wave, frequency, at, duration, volume, envelope);
    },
    burst: (target, { at, duration, volume, filter, frequency, quality }) => {
      parts.sound.burst(target, at, duration, volume, filter, frequency, quality);
    },
  });

/** Help line and buttons of a scooter come before those of the other vehicles */
function addControls(scooters: RentalScooters): void {
  const { texts } = content.scooters;
  // A scooter has no car radio. This part is set up before the radio, so its key never arrives there
  addEventListener('keydown', (event) => {
    if (event.code === 'KeyT' && scooters.isScooter(game.ride)) event.stopImmediatePropagation();
  });
  const nearby = (): ScooterNearby => {
    if (scooters.isScooter(game.ride)) return 'riding';
    const isMapOpen = document.getElementById('big')?.hidden === false;
    return !game.drive && !isMapOpen && scooters.isScooter(parts.vehicles.nearVehicle()) ? 'beside' : 'none';
  };
  const { busHelp, busButtons } = game;
  game.busHelp = () => scooterHelp(texts, nearby()) ?? busHelp();
  game.busButtons = (enter, second) => {
    busButtons(enter, second);
    labelScooterButtons(texts, nearby(), {
      enter,
      horn: document.querySelector('#tc .bN'),
      radio: document.querySelector('#tc .bT'),
    });
  };
}

const createSurroundings = (type: VehicleType, isDetailed: boolean): ScooterSurroundings => ({
  type,
  player: game,
  tiles: () => districts().tiles as ReadonlyMap<string, ScooterTile>,
  tileDistance: (tile, x, z) => parts.districts.tileDistance(tile, x, z),
  tilesAround: keysAround,
  isGroundLoaded: (x, z) => inCore(x, z) || !!tileAt(x, z),
  fleet: parts.vehicles.fleet,
  placeVehicle: parts.vehicles.placeVehicle,
  now: () => performance.now(),
  drawDistance: DRAW_DISTANCE_M[parts.levels.LEVEL],
  searchBudget: isDetailed ? 3 : 2,
});

function createRidePose(scooters: RentalScooters, looks: ScooterLooks): ScooterPart['poseRider'] {
  const rider = createRiderPose(looks.ridden, parts.people.hero, content.scooters.model);
  return (dt) => {
    if (!scooters.isScooter(game.ride)) {
      rider.reset();
      return false;
    }
    const isBraking = Boolean(parts.input.key('Space'));
    rider.pose(dt, {
      steer: game.steerNow,
      speed: game.v,
      isBraking,
      isPushing: !isBraking && isPushing(),
    });
    parts.camera.heroShadow.position.y = HIDDEN_Y;
    return true;
  };
}

function createType(): VehicleType {
  const { vehicle } = content.scooters;
  const [hl, hw] = [vehicle.len / 2, vehicle.wid / 2];
  return { ...vehicle, key: 'scooter', kind: 'scooter', bit: 0, standing: true, hl, hw, rear: hl };
}

export function setup(): void {
  const type = createType();
  parts.vehicles.VEHICLES.scooter = type;
  const isDetailed = parts.levels.DETAIL.big;
  const looks = createLooks(isDetailed);
  const surroundings = createSurroundings(type, isDetailed);
  const scooters = new RentalScooters(surroundings, looks, createParkingGround(type));
  const poseRider = createRidePose(scooters, looks);
  const sounds = createSounds();
  addControls(scooters);
  rentalScooters = {
    list: scooters.list,
    update: () => {
      scooters.update();
    },
    poseRider,
    hum: (isOn) => {
      sounds.hum(isOn, { speed: game.v, topSpeed: type.top, isPushing: isPushing() });
    },
    ring: () => {
      sounds.ring();
    },
    lockSound: (isRented) => {
      sounds.lock(isRented);
    },
    drawOnMap: (pen) => {
      if (!game.drive) drawScootersOnMap(pen, scooters.list, game);
    },
  };
}
