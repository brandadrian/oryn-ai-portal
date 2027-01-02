// SANGAL ONE · Connects the player's phone (src/app/phone) with the former scripts
import { PhoneFeature } from '../../app/phone/phone-feature';
import { audio, playing, sfxBus } from '../audio/sound.js';
import { sayLine, sayVoice } from '../audio/voices.js';
import { levelOn } from '../city/decks.js';
import { content } from '../core/loaded-data.js';
import { C, S, cube, hypot } from '../core/renderer.js';
import { game } from '../core/state.js';
import * as T from 'three';
import { gapAt, seen } from '../traffic/traffic.js';
import { fleet, rectDistance } from '../traffic/vehicles.js';
import { archive } from '../ui/guide.js';
import { info } from '../ui/info.js';
import { settings } from '../ui/settings.js';
import { starting } from '../ui/start.js';
import { campusCast } from './campus-people.js';
import { createGrandmother } from './mustard/grandmother.js';
import { mustard } from './mustard/mustard.js';
import { people } from './people.js';
import { hit } from './player.js';
import { streetPeople } from './street-people.js';

export let playerPhone;

const VOICE_RANGE = 40;

function vehicleDistance(x, z) {
  let nearest = Infinity;
  for (const vehicle of fleet) {
    if (Math.abs(vehicle.x - x) < 16 && Math.abs(vehicle.z - z) < 16)
      nearest = Math.min(nearest, rectDistance(vehicle, x, z));
  }
  return nearest;
}

function createStandIn({ x, z }) {
  const ghost = { group: new T.Group(), limbs: [] };
  streetPeople.resetStandIn(ghost, x, z);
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

function createCalledGrandmother() {
  const grandmother = createGrandmother();
  return {
    figure: grandmother.figure,
    update({ x, z, direction, speed, isTalking }, seconds) {
      const mood = speed > 0.5 || isTalking ? 'chase' : 'waiting';
      grandmother.update({ x, z }, direction, mood, speed, seconds);
    },
    setVisible(isVisible) {
      grandmother.figure.group.visible = isVisible;
    },
  };
}

const homes = {
  pipo: {
    places: () => streetPeople.pipos.map(({ x, z }) => ({ x, z })),
    setAway: (isAway) => streetPeople.pipos.forEach((pipo) => pipo.leave(isAway)),
  },
  sales: {
    places: () => [{ x: campusCast().salesPlace[0], z: campusCast().salesPlace[1] }],
    setAway: (isAway) => campusCast().sendSales(isAway),
  },
  grandmother: {
    places: () => mustard.stands.map((stand) => stand.grandmotherPlace),
    setAway: (isAway) => mustard.setGrandmotherAway(isAway),
  },
};

export function setup() {
  const { shapes, plainFace, kit } = streetPeople;
  const world = {
    kit: {
      parts: kit.parts,
      body: kit.body,
      bend: kit.bend,
      face: plainFace,
      shapes: { ...shapes, cube },
      addToScene: (object) => S.add(object),
    },
    player: () => ({
      x: game.x,
      z: game.z,
      isDriving: Boolean(game.drive),
      isUnderground: Boolean(levelOn?.under),
    }),
    isPaused: () =>
      starting || archive.open || info.open || settings.open || !document.getElementById('big').hidden,
    groundAt: (x, z) => game.ground(x, z),
    clearanceAt: (x, z) => (hit(x, z) ? 0 : gapAt(x, z)),
    vehicleDistance,
    isSeen: (x, z) => seen(x, z, 1),
    say(figure, text, seconds, at) {
      kit.talk(figure, text, seconds * 1000);
      sayLine(text, ...at(), VOICE_RANGE, at);
    },
    sayOnPhone(text, earpiece) {
      const id = content.voices[text];
      if (id) sayVoice(id, game.x, game.z, VOICE_RANGE, earpiece, () => [game.x, game.z]);
    },
    audioOutput: () => (playing() ? { context: audio, destination: sfxBus } : null),
    createPipo: streetPeople.createPipo,
    createGrandmother: createCalledGrandmother,
    createStandIn,
    homes,
    obstacleFor: (id) => (id === 'grandmother' && mustard.chaser ? 'busy' : 'free'),
    giveBratwurst: () => mustard.giveBratwurst(),
    cameraDistance: (x, z) => hypot(x - C.position.x, z - C.position.z),
  };
  const hasKeyboard = !document.documentElement.classList.contains('touch');
  playerPhone = new PhoneFeature(content.phone, world, hasKeyboard);
}
