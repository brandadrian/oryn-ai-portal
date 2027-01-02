// SANGAL ONE · Connects the sounds of city, vehicles and player (src/audio) with the game
import { parts } from '../parts';
import { SoundControls } from '../../audio/sound-controls';
import { SoundMemory } from '../../audio/sound-memory';
import { FunicularSound } from '../../../audio/funicular-sound';
import { Organ } from '../../../audio/organ';
import { PlaceMusic } from '../../../audio/place-music';
import { GameSounds } from '../../../audio/game-sounds';
import { RecordedSounds, type AmbienceWorld } from '../../../audio/recorded-sounds';
import { echoAmount, type Ground, type Place } from '../../../domain/audio/ambience';
import { gardenMiddle } from '../../../domain/people/beer-garden';
import { Mixer } from '../../../audio/mixer';
import { playBurst, playTone } from '../../../audio/play-notes';
import type { SoundWorld, TrafficVehicle as HeardVehicle } from '../../../audio/sound-world';
import type { Studio } from '../../../audio/studio';
import type { VehicleSound } from '../../../domain/audio/engine-sound';
import { nearness as nearnessAt, type VolumeKind, type Volumes } from '../../../domain/audio/loudness';
import type { Burst, Tone } from '../../../domain/audio/sound';
import type { TrafficVehicle } from '../../../domain/traffic/traffic-world';
import type { VehicleType } from '../../../domain/traffic/vehicle';
import { content, measured } from '../core/loaded-data';
import { game } from '../core/state';
import { isGuideOpen, isMapOpen, isSettingsOpen, isStartOpen } from '../open-windows';

const UPDATE_MS = 70;
const USUAL_VOLUMES: Volumes = { all: 70, sfx: 70, radio: 70 };

export let mixer: Mixer;
export let memory: SoundMemory;
/** The player listens on a phone */
export let phone: boolean;
export let soundOn: boolean;
export let volume: Volumes;
/** Both are only there after the first input of the player, ask playing() before */
export let audio: AudioContext;
export let sfxBus: AudioNode;
let sounds: GameSounds;
let controls: SoundControls;

export const playing = (): boolean => Boolean(mixer.playing);

export const nearness = (x: number, z: number, range: number): number =>
  nearnessAt(Math.hypot(x - game.x, z - game.z), range);

function studio(): Studio {
  if (!mixer.studio) throw new Error('The sound has not started yet');
  return mixer.studio;
}

export const gainNode = (value: number, to?: AudioNode): GainNode => studio().createGain(value, to);

export function noiseLoop(
  type: BiquadFilterType,
  hertz: number,
  resonance: number,
): { s: AudioBufferSourceNode; b: BiquadFilterNode; g: GainNode } {
  const { source, filter, gain } = studio().createNoiseLoop(type, hertz, resonance);
  return { s: source, b: filter, g: gain };
}

// Scooters and railway list the values of a note one after the other
type ToneValues = [
  to: AudioNode,
  wave: Tone['wave'],
  hertz: number,
  at: number,
  seconds: number,
  volume: number,
  /** Attack and release in seconds */
  envelope?: { a?: number; r?: number } | undefined,
];

export function tone(...[to, wave, hertz, at, seconds, loudness, envelope]: ToneValues): void {
  const { a: attack, r: release } = envelope ?? {};
  playTone(audio, to, { wave, hertz, at, seconds, volume: loudness, attack, release });
}

type BurstValues = [
  to: AudioNode,
  at: number,
  seconds: number,
  volume: number,
  filter: Burst['filter'],
  hertz: number,
  resonance?: number | undefined,
];

export function burst(...[to, at, seconds, loudness, filter, hertz, resonance]: BurstValues): void {
  const values = { filter, hertz, at, seconds, volume: loudness, resonance };
  playBurst(studio().noise, to, values, Math.random);
}

const soundOf = ({ key: kind, top: topSpeed, tone: pitch, standing }: VehicleType): VehicleSound => ({
  kind,
  topSpeed,
  tone: pitch,
  hasOwnSounds: Boolean(standing),
});

export function sfxHorn(vehicle: TrafficVehicle): void {
  sounds.horn(soundOf(vehicle.type), vehicle, vehicle === game.ride);
}

export function sfxDoor(): void {
  sounds.door();
}

export function sfxFunicularDoor(level: number): void {
  sounds.funicularDoor(level);
}

export function sfxBump(speed: number): void {
  sounds.bump(speed);
}

export function sfxBusDoor(): void {
  sounds.busDoor();
}

export function setVolume(kind: VolumeKind, value: number): void {
  controls.setVolume(kind, value);
}

export function setSound(isOn: boolean): void {
  controls.switchOn(isOn);
}

const isPaused = (): boolean => isStartOpen() || isSettingsOpen() || isGuideOpen() || isMapOpen();

function* traffic(): Generator<HeardVehicle> {
  // Trains have their own sounds
  for (const vehicle of parts.vehicles.fleet as readonly (TrafficVehicle & { rail?: unknown })[]) {
    const { x, z, v: speed, ai, rail, type } = vehicle;
    if (ai && !rail && !type.pedals) yield { x, z, speed, vehicle: soundOf(type) };
  }
}

const ownScooter = () => parts.scooters.rentalScooters as { hum: (isOn: boolean) => void; ring: () => void };

const world: SoundWorld = {
  listener: () => game,
  isPaused,
  ride: () =>
    game.ride && {
      vehicle: soundOf(game.ride.type),
      speed: game.v,
      slide: game.slide,
      isPedalPressed: Boolean(parts.input.key('KeyW', 'KeyS')),
    },
  traffic,
  walk: () => ({
    stride: parts.camera.stride,
    swing: parts.camera.swingLeg,
    isInAir: Boolean(parts.camera.hop),
  }),
  humOwnSounds: (isOn) => {
    ownScooter().hum(isOn);
  },
  ringOwnBell: () => {
    ownScooter().ring();
  },
};

const WALL_LOOK_M = 5;

/** Walls around the player in the four directions */
const wallsAround = (): number =>
  [
    [WALL_LOOK_M, 0],
    [-WALL_LOOK_M, 0],
    [0, WALL_LOOK_M],
    [0, -WALL_LOOK_M],
  ].filter(([dx = 0, dz = 0]) => parts.player.solid(game.x + dx, game.z + dz)).length;

function ground(): Ground {
  const surface = parts.scooters.surfaceAt(game.x, game.z);
  return surface === 'grass' || surface === 'gravel' ? surface : 'paving';
}

const placesOf = (list: readonly { x: number; z: number }[]): Place[] => list.map(({ x, z }) => [x, z]);

/** The measured ones and those of the parks at the station, which the survey of the old town does not reach */
let fountains: readonly Place[] = [];

const ambience: AmbienceWorld = {
  ground,
  isBusPassenger: () => Boolean(game.passenger && !game.passenger.rail),
  trains: () => parts.railway.passingTrains(),
  fountains: () => fountains,
  sausageStands: () => placesOf(content.mustard.stands),
  beerGardens: () => content.beerGardens.gardens.map(gardenMiddle),
  people: () => parts.people.people.filter(({ group }) => group.visible).map(({ group }) => group.position),
  walkers: () =>
    parts.people.people
      .filter(({ group, speed }) => group.visible && speed > 0)
      .map(({ group }) => group.position),
};

function update(): void {
  if (mixer.studio?.context.state !== 'running') return;
  sounds.update();
  parts.radio.radioTick(isPaused() || Boolean(game.ride?.type.standing));
}

export function setup(): void {
  fountains = [...measured.fountains, ...content.stationParks.parks.map(({ fountain }) => fountain.at)];
  phone = !parts.menuHost.hasKeyboard();
  memory = new SoundMemory(localStorage);
  volume = memory.volumes(USUAL_VOLUMES);
  mixer = new Mixer({ volumes: volume, isOn: memory.isOn, isSmallSpeaker: phone, random: Math.random });
  soundOn = mixer.isOn;
  mixer.whenStarted(({ context, effectsBus }) => {
    audio = context;
    sfxBus = effectsBus;
  });
  mixer.whenSwitched((isOn) => {
    soundOn = isOn;
  });
  sounds = new GameSounds(mixer, content.sounds, world, {
    sounds: new RecordedSounds(content.sounds, ambience),
    music: new PlaceMusic(content.sounds.music, content.radio.stations, () => game.a),
    organ: new Organ(content.sounds.organ),
    funicular: new FunicularSound(),
    funicularMotion: () => parts.funicular.motion(),
    echo: () => echoAmount(parts.decks.isPlayerBelow(), wallsAround()),
  });
  controls = new SoundControls(mixer, memory, content.sounds.texts, {
    announce: (text) => {
      parts.vehicles.say(text);
    },
    hasKeyboard: !phone,
  });
  setInterval(update, UPDATE_MS);
}
