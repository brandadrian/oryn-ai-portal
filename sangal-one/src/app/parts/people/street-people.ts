// SANGAL ONE · Pipo, the cheerful rescue-flight fan, and the man who asks for a franc
// Rules: src/domain/people, figures: src/world/people, connection: src/app/people
import type { BufferGeometry, Camera, Material, Object3D } from 'three';
import { parts } from '../parts';
import type { PipoStand } from '../../people/pipo-stand';
import { showBubble, type BubbleOwner } from '../../people/speech-bubbles';
import { createStreetKit } from '../../people/street-kit';
import { StreetPeople } from '../../people/street-people';
import type { StreetWorld } from '../../people/street-world';
import type { TrafficVehicle } from '../../../domain/traffic/traffic-world';
import { rectDistance } from '../../../domain/traffic/vehicle';
import type { PosedFigure } from '../../../world/people/figure-builder';
import { content } from '../core/loaded-data';
import { game } from '../core/state';
import { isReading } from '../open-windows';

/** The building kit for figures, with a speech bubble for them. */
type TalkingKit = ReturnType<typeof createStreetKit> & {
  talk: (figure: { stand: BubbleOwner }, text: string, milliseconds: number) => void;
};

interface StreetPeoplePart {
  readonly isAsking: boolean;
  kit: TalkingKit;
  /** The face shape that all figures share and the picture of the faces. */
  plainFace: [BufferGeometry, Material];
  pipos: PipoStand[];
  createPipo: () => PosedFigure;
  /** For check scripts: sends the man at once. */
  come: () => boolean;
}

export let streetPeople: StreetPeoplePart;

const addToScene = (object: Object3D): void => {
  parts.renderer.S.add(object);
};

const mixer: StreetWorld['mixer'] = {
  context: () => parts.sound.audio,
  effects: () => parts.sound.sfxBus,
  isPlaying: () => parts.sound.playing(),
  gainNode: (volume, target) => parts.sound.gainNode(volume, target),
  tone: (to, { wave, frequency, at, duration, volume, envelope }) => {
    parts.sound.tone(to, wave, frequency, at, duration, volume, envelope);
  },
  burst: (to, { at, duration, volume, filter, frequency, quality }) => {
    parts.sound.burst(to, at, duration, volume, filter, frequency, quality);
  },
};

/** What the man sees of the city: where he can walk and who is in the way. */
const createSurroundings = () => ({
  groundAt: (x: number, z: number) => game.ground(x, z),
  clearanceAt: (x: number, z: number) => parts.traffic.gapAt(x, z),
  isStreet: parts.people.isOnCarriageway,
  isSeen: (x: number, z: number, radius: number) => parts.traffic.seen(x, z, radius),
  vehicles: () => parts.vehicles.fleet as readonly TrafficVehicle[],
  distanceToVehicle: rectDistance,
  passers: () => parts.people.people,
  random: Math.random,
});

const createObstacleLists = (): StreetWorld['obstacles'] => ({
  forPlayer: parts.player.MONUMENTS,
  grid: parts.traffic.GAP,
  whenTileIsBuilt: parts.districtBuild.tileHooks,
  isInOldTown: (x, z) => parts.districts.inCore(x, z),
  tileKey: (x, z) => parts.districts.tileKey(x, z),
});

function createKit(): TalkingKit {
  const tools = {
    shirt: parts.people.shirtGeo,
    sleeves: parts.people.sleeves,
    trousers: parts.people.trousers,
    addToScene,
    addShadow: parts.people.shadow,
  };
  return {
    ...createStreetKit(tools, parts.renderer.cube),
    talk: (figure, text, milliseconds) => {
      showBubble(parts.reactions.bubbles, figure.stand, text, milliseconds);
    },
  };
}

function plainFaceOf([shape]: readonly BufferGeometry[]): [BufferGeometry, Material] {
  if (!shape) throw new Error('The passers-by have no face');
  return [shape, parts.people.portraitMat];
}

export function setup(): void {
  const kit = createKit();
  const plainFace = plainFaceOf(parts.people.faces);
  const street = new StreetPeople({
    ...createSurroundings(),
    content: content.streetPeople,
    pipoLines: content.talk.pipo,
    kit,
    face: plainFace,
    addToScene,
    player() {
      const { x, z, a: heading, v: speed } = game;
      return { x, y: parts.player.standY(), z, heading, speed, isDriving: game.drive };
    },
    cameraDistance: (x, z) => {
      const { position } = parts.renderer.C as Camera;
      return Math.hypot(x - position.x, z - position.z);
    },
    isCovered: isReading,
    isPlayerOnGround: () => !parts.decks.levelOn,
    isSoundReady: () => !parts.sound.soundOn || parts.sound.playing(),
    isHelloHeld: () => parts.start.starting || parts.pipoGreeting.isHelloHeld(),
    // No rescue helicopter flies yet
    helicopter: () => null,
    bubbles: () => parts.reactions.bubbles,
    sayLine: (...line) => parts.voices.sayLine(...line),
    mixer,
    loudnessAt: ({ x, z }, range) => parts.sound.nearness(x, z, range),
    obstacles: createObstacleLists(),
  });
  street.run(() => parts.loop.cityTime);
  streetPeople = {
    get isAsking() {
      return street.isAsking;
    },
    kit,
    plainFace,
    pipos: street.pipos,
    createPipo: () => street.createPipo(),
    come: () => street.callMan(),
  };
}
