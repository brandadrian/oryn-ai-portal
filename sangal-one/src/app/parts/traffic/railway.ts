// SANGAL ONE · Appenzeller Bahn: connects track, stops and the trains of S21 and S22 with the game. Track, timetable and
// texts: rail.json. Every train follows the clock; only what is nearby is drawn and brakes for others
import type { Group, Object3D, PerspectiveCamera } from 'three';
import type { RoadVehicle } from '../../traffic/road-vehicle';
import { TrackClearance } from '../../transit/track-clearance';
import type { RailGame } from '../../transit/rail-game';
import { createTrainControls } from '../../transit/train-controls';
import { TrainRide } from '../../transit/train-ride';
import { TrainService } from '../../transit/train-service';
import { RailSounds } from '../../../audio/rail-sounds';
import type { DistrictMap } from '../../../domain/city/district-map';
import { lineGap } from '../../../domain/traffic/district-ground';
import { releaseTraffic } from '../../../domain/traffic/path';
import type { Ai } from '../../../domain/traffic/traffic-world';
import { rectDistance, type Placed, type VehicleType } from '../../../domain/traffic/vehicle';
import { createRailNetwork, type RailNetwork } from '../../../domain/transit/rail-network';
import { isTrainComing, platformSide } from '../../../domain/transit/rail-rules';
import type { Schedule } from '../../../domain/transit/timetable';
import { trackAlong, trackBeside, trackSpot } from '../../../domain/transit/track';
import { cellKey } from '../../../domain/transit/track-pairs';
import { outsideHill, tilesAroundRoadbed } from '../../../domain/transit/track-tiles';
import { isInOutline } from '../../../shared/geometry';
import { createRailScene } from '../../../world/transit/create-scene';
import { createLiveBoard } from '../../../world/transit/live-board';
import { createStopBoard } from '../../../world/transit/stop-board';
import { PlatformDrawer } from '../../../world/transit/platform-mesh';
import { createRailMaterials } from '../../../world/transit/rail-materials';
import type { RailScene, RailWorld } from '../../../world/transit/rail-scene';
import { RailTiles } from '../../../world/transit/rail-tiles';
import { TrackBuilder } from '../../../world/transit/track-mesh';
import { createTunnelTube } from '../../../world/transit/tunnel-mesh';
import type { TileView } from '../../../world/city/district/tile-view';
import { LAMP } from '../../../world/vehicles/car-body';
import { TrainBody } from '../../../world/vehicles/train-body';
import { createTrainBuilder } from '../../../world/vehicles/train-builder';
import { HALF_WIDTH } from '../../../world/vehicles/train-model';
import type { ModelRun } from '../../../world/vehicles/train-types';
import { content } from '../core/loaded-data';
import { game } from '../core/state';
import { parts } from '../parts';
import { startDepartureBoards } from './departure-boards';

/** For the traffic a piece of a train is a vehicle like a bus. Its length is that of the piece */
const TRAIN_TYPE: Omit<VehicleType, 'len' | 'hl'> = {
  key: 'bus',
  bit: 4,
  kind: 'tango',
  name: 'Zug der Appenzeller Bahnen',
  wid: HALF_WIDTH * 2,
  hw: HALF_WIDTH,
  hgt: 3.7,
  wb: 4,
  acc: 1,
  top: 17,
  turn: 0,
  bite: 0,
  quick: 1,
  grip: 6,
  brake: 3,
  cam: 16,
  tone: 0.3,
  rear: 5,
};
/** Marks a train as driven, so that the traffic leaves it alone */
const DRIVER: Partial<Ai> = { path: [], hold: [], stuck: 0, wait: 0, from: 0, to: 0, at: 0, back: 0, rub: 0 };
const STATION_STOP = 'St. Gallen';
const BOARD_FROM_TRACK_M = 3.4;
/** Trains get a model within this distance, but not farther than the tiles are loaded */
const NEAR_M = 420;
const LEAVES_AWAY = { inside: 1, outside: 16 } as const;

let net: RailNetwork;
let trains: TrainService;
let ride: TrainRide;
let sounds: RailSounds;
let tunnelTube: Group;

/** For the browser tests */
export let railway: { schedule: Schedule; runs: TrainService['runs']; clock: number };

const districts = (): DistrictMap => parts.districts.districts;
const camera = (): PerspectiveCamera => parts.renderer.C;
const groundAt = (x: number, z: number): number => game.ground(x, z);

let passing: { x: number; z: number; speed: number }[] = [];
/** Places of the trains near the player, without the one the player sits in */
export const passingTrains = (): typeof passing => passing;

export const onRails = (x: number, z: number): boolean => net.isOnRails(x, z);

/** One step of all trains */
export function railwayStep(dt: number): void {
  if (!dt) return;
  trains.step(dt);
  const ridden = game.passenger?.rail;
  if (ridden) ride.carry();
  const heard = trains.near.flatMap(({ model, v: speed }) => {
    if (!model) return [];
    const cars = model.cars.map(({ ve: { x, z, hidden } }) => ({ x, z, hidden: !!hidden }));
    return [{ speed, isRidden: game.passenger?.rail === model, cars }];
  });
  sounds.update(heard, performance.now());
  passing = heard.flatMap(({ isRidden, speed, cars }) =>
    isRidden ? [] : cars.filter(({ hidden }) => !hidden).map(({ x, z }) => ({ x, z, speed })),
  );
}

/** For the road traffic: does a train come soon on the track at (x, z)? Who stands on it already drives away */
export function railAhead(vehicle: Placed, x: number, z: number): boolean {
  if (!trains.near.length) return false;
  const coming = trains.near.map(({ dir, s: at, v: speed, halt, rest }) => ({
    direction: dir,
    at,
    speed,
    isHalting: !!halt,
    rest,
  }));
  return isTrainComing(
    coming,
    net.tracks,
    (direction, cellX, cellZ) => net.cells[direction]?.get(cellKey(cellX, cellZ)),
    { x, z },
    { x: vehicle.x, z: vehicle.z, heading: vehicle.a, halfLength: vehicle.type.hl },
  );
}

const rideText = ({ ref, dest }: Pick<ModelRun, 'ref' | 'dest'>): string =>
  content.rail.service.texts.ride.replace('{ref}', ref).replace('{destination}', dest);

const doorSound = (): void => {
  parts.sound.sfxDoor();
};

const createBody = (): TrainBody =>
  new TrainBody({
    scene: parts.renderer.S,
    tracks: net.tracks,
    bodywork: createTrainBuilder,
    paintwork: parts.vehicles.paintwork,
    signTexture: () => parts.renderer.tex(1024, 512, () => undefined, true),
    shadow: (parent, width, depth) => {
      parts.people.shadow(parent, width, depth);
    },
    detailed: (parts.levels.DETAIL as { big: boolean }).big,
    lamp: LAMP,
    cameraPosition: camera().position,
    unitNames: content.rail.service.unitNames,
    rideText,
    vehicleType: TRAIN_TYPE,
    driverAi: DRIVER,
  });

const createSounds = (): RailSounds =>
  new RailSounds({
    isPlaying: () => parts.sound.playing(),
    currentTime: () => parts.sound.audio.currentTime,
    nearness: (x, z, range) => parts.sound.nearness(x, z, range),
    bellTone: (hertz, start, volume, release) => {
      parts.sound.tone(parts.sound.sfxBus, 'sine', hertz, start, 0.02, volume, { r: release, a: 0.002 });
    },
    noiseLoop: (type, hertz, resonance) => {
      const loop = parts.sound.noiseLoop(type, hertz, resonance) as { g: GainNode; b: BiquadFilterNode };
      return { gain: loop.g.gain, frequency: loop.b.frequency };
    },
  });

/** What the trains need of the game. All vehicles they hand back come from the fleet */
const createGame = (): RailGame => ({
  player: game,
  fleet: parts.vehicles.fleet,
  ownCar: parts.vehicles.ownCar,
  groundAt,
  feetHeight: () => parts.decks.feet(),
  rectDistance: (car, x, z) => rectDistance(car as RoadVehicle, x, z),
  isSeen: (car) => parts.traffic.seenCar(car),
  enterTraffic: (car, isOpen) => parts.traffic.enterTraffic(car as RoadVehicle, isOpen),
  releaseTraffic: (car) => {
    releaseTraffic(car as RoadVehicle);
  },
  isPoseFree: (car, x, z, heading) => parts.vehicles.poseFree(car as RoadVehicle, x, z, heading),
  clearPeople: (car, x, z, heading) => parts.reactions.clearPeople(car as RoadVehicle, x, z, heading),
  isPersonNear: (x, z, radius) =>
    (parts.people.people as { group: Object3D }[]).some(
      ({ group: { visible, position } }) => visible && Math.hypot(position.x - x, position.z - z) < radius,
    ),
  now: () => performance.now(),
  ring: (run, count) => {
    const track = net.tracks[run.dir];
    if (!track) return;
    const [x, , z] = trackSpot(track, run.s);
    sounds.ring({ x, z }, game.passenger?.rail?.run === run, count);
  },
  doorSound,
});

const createTrains = (railGame: RailGame): TrainService =>
  new TrainService({
    service: content.rail.service,
    tracks: net.tracks,
    schedule: net.schedule,
    singles: net.sections,
    game: railGame,
    body: createBody(),
    clearance: new TrackClearance(net.tracks, railGame, HALF_WIDTH, net.isOnRails),
    nearLimit: Math.min(NEAR_M, (parts.districts.VIEW as { load: number }).load * 0.95),
  });

const createRide = (railGame: RailGame): TrainRide =>
  new TrainRide(content.rail.service, net.tracks, railGame, {
    say: (text) => {
      parts.vehicles.say(text);
    },
    isBlocked: (x, z) => parts.player.hit(x, z),
    isObstacleNear: (x, z, margin) =>
      (parts.trees.collisions as [number, number, number][]).some(
        ([otherX, otherZ, radius]) => Math.hypot(otherX - x, otherZ - z) < radius + margin,
      ),
    resetLevel: () => {
      parts.decks.levelReset();
    },
    doorSound,
    placeCamera: ([x, y, z], pitch, yaw) => {
      camera().position.set(x, y, z);
      camera().rotation.set(pitch, yaw, 0, 'YXZ');
    },
    setView: ({ isDeep, isInside }) => {
      tunnelTube.visible = isDeep;
      (parts.renderer.sky as Object3D).position.copy(camera().position);
      parts.trees.leafClear.value = isInside || isDeep ? LEAVES_AWAY.inside : LEAVES_AWAY.outside;
      (parts.people.hero as { group: Object3D }).group.visible = false;
    },
    lastLook: () => parts.input.lastLook,
    now: () => performance.now(),
    groundAt,
  });

/** The train next to the player on foot */
function nearTrain(): RoadVehicle | null {
  if (game.drive || document.getElementById('big')?.hidden === false) return null;
  const vehicle = parts.vehicles.nearVehicle();
  return vehicle?.rail ? vehicle : null;
}

const createWorld = (): RailWorld => ({
  tileKey: (x, z) => parts.districts.tileKey(x, z),
  inRing: isInOutline,
  isInFootprint: (x, z) => parts.terrain.footprint(x, z),
  isDistrictSolid: (x, z) => game.districtSolid(x, z),
  addObstacle: (x, z, radius) => {
    (parts.trees.collisions as [number, number, number][]).push([x, z, radius]);
  },
  roadWidth: (kind) => parts.districtBuild.ROAD_STYLE[kind.replace('_link', '')]?.[0] ?? 3,
  lineGap,
  addStrip: ({ from, to, heights, halfWidth }) => {
    parts.decks.addStrip(...from, ...to, ...heights, halfWidth, { thick: 0.3, name: null });
  },
});

/** Every tile draws its piece of the track; what lies at the edge of the old town is drawn at once */
function addTrackTo(scene: RailScene, tileAt: (x: number, z: number) => string): void {
  const [east] = scene.tracks;
  if (!east) return;
  const grit = parts.districtBuild.withGrit;
  const materials = createRailMaterials({ grit, random: Math.random });
  const rules = {
    around: tilesAroundRoadbed(net.tracks, tileAt),
    tileOfPoint: (direction: number, i: number) => {
      const track = net.tracks[direction];
      return tileAt(track?.x[i] ?? 0, track?.z[i] ?? 0);
    },
    isOutsideHill: outsideHill(east, scene.mouths),
  };
  const drawer = new PlatformDrawer(net.tracks, materials);
  const tiles = new RailTiles(scene, rules, new TrackBuilder(scene, materials, drawer));
  const heightIn = (tile: TileView) => (x: number, z: number) => parts.districts.tileHeight(tile, x, z);
  parts.districtBuild.tileHooks.push((tile, phase) => {
    if (phase === 0) {
      const { pointsPerSide: size, step } = districts();
      const { x0, z0, ground } = tile;
      tiles.prepare(tile, { x0, z0, size, step, ground }, heightIn(tile));
      return;
    }
    const track = tiles.build(tile, heightIn(tile));
    if (track) tile.group.add(track);
  });
  // Painted into the ground too, to be seen from far away
  parts.districtBuild.paintHooks.push((tile, pen, phase) => {
    if (phase === 1) tiles.paint(tile, pen);
  });
  const core = tiles.buildCore(groundAt);
  if (!core) return;
  parts.renderer.S.add(core);
  parts.districts.coreParts.push(core);
}

/** The board of the Appenzeller Bahn beside its stop at the station */
function addStationBoard(): void {
  const track = net.tracks[0];
  const stop = net.stops.find(({ name }) => name === STATION_STOP);
  if (!track || !stop) return;
  const index = stop.at[0] ?? 0;
  const side = platformSide(content.rail.service, STATION_STOP, 0);
  const [x, y, z] = trackBeside(track, index, side * BOARD_FROM_TRACK_M);
  const [east, south] = trackAlong(track, index);
  const board = createLiveBoard('St. Gallen Bahnhof', { train: STATION_STOP });
  const heading = Math.atan2(east, south) + Math.PI / 2;
  parts.renderer.S.add(createStopBoard({ x, y, z, heading }, board.material));
  (parts.trees.collisions as [number, number, number][]).push([x, z, 0.15]);
}

export function setup(): void {
  const isInTown = (x: number, z: number): boolean => parts.districts.inCore(x, z);
  net = createRailNetwork(content.rail, { isInTown, groundAt });
  sounds = createSounds();
  const railGame = createGame();
  trains = createTrains(railGame);
  ride = createRide(railGame);
  const controls = { bus: { ...game }, passenger: () => game.passenger, ride, nearTrain, rideText };
  Object.assign(game, createTrainControls(controls));
  const tileAt = (x: number, z: number) => (isInTown(x, z) ? 'core' : parts.districts.tileKey(x, z));
  const scene = createRailScene(net, content.rail, createWorld(), tileAt);
  addTrackTo(scene, tileAt);
  addStationBoard();
  startDepartureBoards(trains, net.schedule);
  // Seen only on the way through the tunnel
  tunnelTube = createTunnelTube(scene);
  parts.renderer.S.add(tunnelTube);
  railway = {
    schedule: net.schedule,
    runs: trains.runs,
    get clock() {
      return trains.clock;
    },
    set clock(time) {
      trains.setClock(time);
    },
  };
}
