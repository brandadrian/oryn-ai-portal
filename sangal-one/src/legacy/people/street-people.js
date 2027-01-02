// SANGAL ONE · Pipo, the cheerful rescue-flight fan, and the man who asks for a franc
// Thin adapter: the rules are in src/domain/people, the figures in src/world/people, the connection in src/app/people
import { showBubble } from '../../app/people/speech-bubbles';
import { createStreetKit } from '../../app/people/street-kit';
import { StreetPeople } from '../../app/people/street-people';
import { resetStandIn } from '../../domain/people/stand-in';
import { audio, burst, gainNode, nearness, playing, sfxBus, soundOn, tone } from '../audio/sound.js';
import { sayLine } from '../audio/voices.js';
import { levelOn } from '../city/decks.js';
import { tileHooks } from '../city/district-build.js';
import { inCore, tileKey } from '../city/districts.js';
import { content } from '../core/loaded-data.js';
import { cityTime } from '../core/loop.js';
import { C, S, cube, hypot } from '../core/renderer.js';
import { game } from '../core/state.js';
import { GAP, gapAt, seen } from '../traffic/traffic.js';
import { fleet, rectDistance } from '../traffic/vehicles.js';
import { archive } from '../ui/guide.js';
import { info } from '../ui/info.js';
import { faces, people, portraitMat, shadow, shirtGeo, sleeves, trousers } from './people.js';
import { MONUMENTS, standY } from './player.js';
import { bubbles } from './reactions.js';

export let streetPeople;

export function setup() {
  const addToScene = (object) => S.add(object);
  const tools = { shirt: shirtGeo, sleeves, trousers, addToScene, addShadow: shadow };
  const kit = createStreetKit(tools, cube);
  const plainFace = [faces[0], portraitMat];
  const talk = (figure, text, milliseconds) => showBubble(bubbles, figure.stand, text, milliseconds);
  const mixer = {
    context: () => audio,
    effects: () => sfxBus,
    isPlaying: () => playing(),
    gainNode: (volume, target) => gainNode(volume, target),
    tone: (to, { wave, frequency, at, duration, volume, envelope }) =>
      tone(to, wave, frequency, at, duration, volume, envelope),
    burst: (to, { at, duration, volume, filter, frequency, quality }) =>
      burst(to, at, duration, volume, filter, frequency, quality),
  };
  const street = new StreetPeople({
    content: content.streetPeople,
    pipoLines: content.talk.pipo,
    kit,
    face: plainFace,
    addToScene,
    player() {
      const { x, z, a: heading, v: speed } = game;
      return { x, y: standY(), z, heading, speed, isDriving: Boolean(game.drive) };
    },
    groundAt: (x, z) => game.ground(x, z),
    clearanceAt: (x, z) => gapAt(x, z),
    isSeen: (x, z, radius) => seen(x, z, radius),
    vehicles: () => fleet,
    distanceToVehicle: (vehicle, x, z) => rectDistance(vehicle, x, z),
    passers: () => people,
    random: Math.random,
    cameraDistance: (x, z) => hypot(x - C.position.x, z - C.position.z),
    isCovered: () => archive.open || info.open || !document.getElementById('big').hidden,
    isPlayerOnGround: () => !levelOn,
    isSoundReady: () => !soundOn || playing(),
    helicopter: () => (window.rega?.flying ? window.rega : null),
    bubbles: () => bubbles,
    sayLine: (...args) => sayLine(...args),
    mixer,
    loudnessAt: ({ x, z }, range) => nearness(x, z, range),
    obstacles: {
      forPlayer: MONUMENTS,
      grid: GAP,
      whenTileIsBuilt: tileHooks,
      isInOldTown: (x, z) => inCore(x, z),
      tileKey: (x, z) => tileKey(x, z),
    },
  });
  street.run(() => cityTime);
  streetPeople = {
    get asking() {
      return street.isAsking;
    },
    kit: { ...kit, talk },
    shapes: { rod: kit.shapes.rod, ball: kit.shapes.round, cube },
    plainFace,
    createPipo: () => street.createPipo(),
    resetStandIn,
    pipos: street.pipos,
    // For check scripts: streetPeople.come() sends the man at once
    man: street.man,
    ghost: street.man.standIn,
    come: () => street.callMan(),
  };
}
