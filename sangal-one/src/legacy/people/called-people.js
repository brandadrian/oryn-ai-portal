// SANGAL ONE · Connects the player's phone (src/app/phone) with the former scripts
import { rectDistance } from '../../domain/traffic/vehicle';
import { parts } from '../parts.js';
import { PhoneFeature } from '../../app/phone/phone-feature';
import { content } from '../core/loaded-data.js';
import { game } from '../core/state.js';
import * as T from 'three';

/** What new features need from the former scripts. */
export let gameWorld;
export let playerPhone;

const VOICE_RANGE = 40;

function vehicleDistance(x, z) {
  let nearest = Infinity;
  for (const vehicle of parts.vehicles.fleet) {
    if (Math.abs(vehicle.x - x) < 16 && Math.abs(vehicle.z - z) < 16)
      nearest = Math.min(nearest, rectDistance(vehicle, x, z));
  }
  return nearest;
}

function createStandIn({ x, z }) {
  const ghost = { group: new T.Group(), limbs: [] };
  parts.streetPeople.streetPeople.resetStandIn(ghost, x, z);
  parts.people.people.push(ghost);
  return {
    follow(place, y, ahead) {
      const push = { x: ghost.ox, z: ghost.oz };
      Object.assign(ghost, { ox: 0, oz: 0, still: 0, turn: false, home: null });
      Object.assign(ghost, { X: place.x, Z: place.z, U: ahead.x, V: ahead.z });
      ghost.group.position.set(place.x, y, place.z);
      return push;
    },
    remove() {
      const index = parts.people.people.indexOf(ghost);
      if (index >= 0) parts.people.people.splice(index, 1);
    },
  };
}

function createCalledTrudi() {
  const trudi = parts.wurstTrudi.createTrudi();
  return {
    figure: trudi.figure,
    update({ x, z, direction, speed, isTalking, isAngry }, seconds) {
      const mood = isAngry ? 'chase' : isTalking ? 'selling' : 'waiting';
      trudi.update({ x, z }, direction, mood, speed, seconds);
    },
    setVisible(isVisible) {
      trudi.figure.group.visible = isVisible;
    },
  };
}

const homes = {
  pipo: {
    places: () => parts.streetPeople.streetPeople.pipos.map(({ x, z }) => ({ x, z })),
    setAway: (isAway) => parts.streetPeople.streetPeople.pipos.forEach((pipo) => pipo.leave(isAway)),
  },
  sales: {
    places: () => [
      { x: parts.campusPeople.campusCast().salesPlace[0], z: parts.campusPeople.campusCast().salesPlace[1] },
    ],
    setAway: (isAway) => parts.campusPeople.campusCast().sendSales(isAway),
  },
  trudi: {
    places: () => parts.mustard.mustard.stands.map((stand) => stand.trudiPlace),
    setAway: (isAway) => parts.mustard.mustard.setTrudiAway(isAway),
  },
};

export function setup() {
  const { shapes, plainFace, kit } = parts.streetPeople.streetPeople;
  gameWorld = {
    kit: {
      parts: kit.parts,
      body: kit.body,
      bend: kit.bend,
      face: plainFace,
      shapes: { ...shapes, cube: parts.renderer.cube },
      addToScene: (object) => parts.renderer.S.add(object),
    },
    player: () => ({
      x: game.x,
      z: game.z,
      isDriving: Boolean(game.drive),
      isUnderground: Boolean(parts.decks.levelOn?.under),
    }),
    isPaused: () =>
      parts.start.starting ||
      parts.guide.archive.open ||
      parts.info.info.open ||
      parts.settings.settings.open ||
      !document.getElementById('big').hidden,
    groundAt: (x, z) => game.ground(x, z),
    clearanceAt: (x, z) => (parts.player.hit(x, z) ? 0 : parts.traffic.gapAt(x, z)),
    vehicleDistance,
    isSeen: (x, z) => parts.traffic.seen(x, z, 1),
    say(figure, text, seconds, at) {
      kit.talk(figure, text, seconds * 1000);
      parts.voices.sayLine(text, ...at(), VOICE_RANGE, at);
    },
    sayOnPhone(text, earpiece) {
      const id = content.voices[text];
      if (id) parts.voices.sayVoice(id, game.x, game.z, VOICE_RANGE, earpiece, () => [game.x, game.z]);
    },
    audioOutput: () =>
      parts.sound.playing() ? { context: parts.sound.audio, destination: parts.sound.sfxBus } : null,
    createPipo: parts.streetPeople.streetPeople.createPipo,
    createTrudi: createCalledTrudi,
    createStandIn,
    homes,
    obstacleFor: (id) => (id === 'trudi' && parts.mustard.mustard.chaser ? 'busy' : 'free'),
    giveBratwurst: () => parts.mustard.mustard.giveBratwurst(),
    cameraDistance: (x, z) => Math.hypot(x - parts.renderer.C.position.x, z - parts.renderer.C.position.z),
  };
  const hasKeyboard = !document.documentElement.classList.contains('touch');
  playerPhone = new PhoneFeature(content.phone, gameWorld, hasKeyboard);
}
