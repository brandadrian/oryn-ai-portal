// SANGAL ONE · Connects the player's phone (src/app/phone) with the game
import { Group, type Camera } from 'three';
import { parts } from '../parts';
import type { GameWorld, StandIn } from '../../phone/game-world';
import { PhoneFeature } from '../../phone/phone-feature';
import { resetStandIn } from '../../../domain/people/stand-in';
import type { TrafficVehicle } from '../../../domain/traffic/traffic-world';
import { rectDistance } from '../../../domain/traffic/vehicle';
import type { Point } from '../../../shared/geometry';
import type { VisitorFigure } from '../../../world/people/figure-kit';
import { content } from '../core/loaded-data';
import { game } from '../core/state';
import { isAnyWindowOpen } from '../open-windows';

/** What new features need from the game. */
export let gameWorld: GameWorld;
export let playerPhone: PhoneFeature;

const VOICE_RANGE = 40;
/** Vehicles further away than this on one axis do not count. */
const VEHICLE_REACH = 16;

function vehicleDistance(x: number, z: number): number {
  let nearest = Infinity;
  for (const vehicle of parts.vehicles.fleet as readonly TrafficVehicle[]) {
    if (Math.abs(vehicle.x - x) < VEHICLE_REACH && Math.abs(vehicle.z - z) < VEHICLE_REACH)
      nearest = Math.min(nearest, rectDistance(vehicle, x, z));
  }
  return nearest;
}

function createStandIn({ x, z }: Point): StandIn {
  const { people } = parts.people;
  const ghost = resetStandIn({ group: new Group(), limbs: [] }, x, z);
  people.push(ghost);
  return {
    follow(place, y, ahead) {
      const push = { x: ghost.ox, z: ghost.oz };
      Object.assign(ghost, { ox: 0, oz: 0, still: 0, turn: false, home: null });
      Object.assign(ghost, { X: place.x, Z: place.z, U: ahead.x, V: ahead.z });
      ghost.group.position.set(place.x, y, place.z);
      return push;
    },
    remove() {
      const index = people.indexOf(ghost);
      if (index >= 0) people.splice(index, 1);
    },
  };
}

function createCalledTrudi(): VisitorFigure {
  const trudi = parts.wurstTrudi.createTrudi();
  return {
    figure: trudi.figure,
    update({ x, z, direction, speed, isTalking, isAngry }, seconds) {
      const calmMood = isTalking ? 'selling' : 'waiting';
      trudi.update({ x, z }, direction, isAngry ? 'chase' : calmMood, speed, seconds);
    },
    setVisible(isVisible) {
      trudi.figure.group.visible = isVisible;
    },
  };
}

const homes: GameWorld['homes'] = {
  pipo: {
    places: () => parts.streetPeople.streetPeople.pipos.map(({ x, z }) => ({ x, z })),
    setAway: (isAway) => {
      for (const pipo of parts.streetPeople.streetPeople.pipos) pipo.leave(isAway);
    },
  },
  sales: {
    places: () => [parts.campusPeople.seminar.placeOf('sales')],
    setAway: (isAway) => {
      parts.campusPeople.seminar.setAway('sales', isAway);
    },
  },
  trudi: {
    places: () => parts.mustard.mustard.stands.map((stand) => stand.trudiPlace),
    setAway: (isAway) => {
      parts.mustard.mustard.setTrudiAway(isAway);
    },
  },
};

function createKit(): GameWorld['kit'] {
  const { plainFace, kit } = parts.streetPeople.streetPeople;
  return {
    parts: kit.parts,
    body: kit.body,
    bend: kit.bend,
    face: plainFace,
    shapes: { rod: kit.shapes.rod, ball: kit.shapes.round, cube: kit.shapes.cube },
    addToScene: (object) => parts.renderer.S.add(object),
  };
}

const talking: Pick<GameWorld, 'say' | 'sayOnPhone' | 'audioOutput'> = {
  say(figure, text, seconds, at) {
    parts.streetPeople.streetPeople.kit.talk(figure, text, seconds * 1000);
    parts.voices.sayLine(text, ...at(), VOICE_RANGE, at);
  },
  sayOnPhone(text, earpiece) {
    const id = content.voices[text];
    const follow = () => ({ x: game.x, z: game.z });
    if (id) void parts.voices.sayVoice(id, game.x, game.z, VOICE_RANGE, { destination: earpiece, follow });
  },
  audioOutput: () =>
    parts.sound.playing() ? { context: parts.sound.audio, destination: parts.sound.sfxBus } : null,
};

const visitors: Pick<
  GameWorld,
  'createPipo' | 'createTrudi' | 'createStandIn' | 'homes' | 'obstacleFor' | 'giveBratwurst'
> = {
  createPipo: () => parts.streetPeople.streetPeople.createPipo(),
  createTrudi: createCalledTrudi,
  createStandIn,
  homes,
  obstacleFor: (id) => (id === 'trudi' && parts.mustard.mustard.chaser ? 'busy' : 'free'),
  giveBratwurst: () => {
    parts.mustard.mustard.giveBratwurst();
  },
};

export function setup(): void {
  gameWorld = {
    ...talking,
    ...visitors,
    kit: createKit(),
    player: () => ({
      x: game.x,
      z: game.z,
      isDriving: game.drive,
      isUnderground: Boolean((parts.decks.levelOn as { under?: boolean } | null)?.under),
    }),
    isPaused: () => isAnyWindowOpen() || parts.footballTraining.isShooting(),
    groundAt: (x, z) => game.ground(x, z),
    clearanceAt: (x, z) => (parts.player.hit(x, z) ? 0 : parts.traffic.gapAt(x, z)),
    isStreet: parts.people.isOnCarriageway,
    vehicleDistance,
    isSeen: (x, z) => parts.traffic.seen(x, z, 1),
    cameraDistance: (x, z) => {
      const { position } = parts.renderer.C as Camera;
      return Math.hypot(x - position.x, z - position.z);
    },
  };
  playerPhone = new PhoneFeature(
    content.phone,
    gameWorld,
    parts.missions.missions.jobs,
    parts.menuHost.hasKeyboard(),
  );
}
