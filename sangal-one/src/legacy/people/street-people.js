// SANGAL ONE · Pipo, the cheerful rescue-flight fan, and the man who asks for a franc
// Thin adapter: the rules are in src/domain/people, the figures in src/world/people, the connection in src/app/people
import { rectDistance } from '../../domain/traffic/vehicle';
import { parts } from '../parts.js';
import { showBubble } from '../../app/people/speech-bubbles';
import { createStreetKit } from '../../app/people/street-kit';
import { StreetPeople } from '../../app/people/street-people';
import { resetStandIn } from '../../domain/people/stand-in';
import { content } from '../core/loaded-data.js';
import { game } from '../core/state.js';

export let streetPeople;

export function setup() {
  const addToScene = (object) => parts.renderer.S.add(object);
  const tools = {
    shirt: parts.people.shirtGeo,
    sleeves: parts.people.sleeves,
    trousers: parts.people.trousers,
    addToScene,
    addShadow: parts.people.shadow,
  };
  const kit = createStreetKit(tools, parts.renderer.cube);
  const plainFace = [parts.people.faces[0], parts.people.portraitMat];
  const talk = (figure, text, milliseconds) =>
    showBubble(parts.reactions.bubbles, figure.stand, text, milliseconds);
  const mixer = {
    context: () => parts.sound.audio,
    effects: () => parts.sound.sfxBus,
    isPlaying: () => parts.sound.playing(),
    gainNode: (volume, target) => parts.sound.gainNode(volume, target),
    tone: (to, { wave, frequency, at, duration, volume, envelope }) =>
      parts.sound.tone(to, wave, frequency, at, duration, volume, envelope),
    burst: (to, { at, duration, volume, filter, frequency, quality }) =>
      parts.sound.burst(to, at, duration, volume, filter, frequency, quality),
  };
  const street = new StreetPeople({
    content: content.streetPeople,
    pipoLines: content.talk.pipo,
    kit,
    face: plainFace,
    addToScene,
    player() {
      const { x, z, a: heading, v: speed } = game;
      return { x, y: parts.player.standY(), z, heading, speed, isDriving: Boolean(game.drive) };
    },
    groundAt: (x, z) => game.ground(x, z),
    clearanceAt: (x, z) => parts.traffic.gapAt(x, z),
    isSeen: (x, z, radius) => parts.traffic.seen(x, z, radius),
    vehicles: () => parts.vehicles.fleet,
    distanceToVehicle: (vehicle, x, z) => rectDistance(vehicle, x, z),
    passers: () => parts.people.people,
    random: Math.random,
    cameraDistance: (x, z) => Math.hypot(x - parts.renderer.C.position.x, z - parts.renderer.C.position.z),
    isCovered: () =>
      parts.guide.archive.open || parts.info.info.open || !document.getElementById('big').hidden,
    isPlayerOnGround: () => !parts.decks.levelOn,
    isSoundReady: () => !parts.sound.soundOn || parts.sound.playing(),
    helicopter: () => (window.rega?.flying ? window.rega : null),
    bubbles: () => parts.reactions.bubbles,
    sayLine: (...args) => parts.voices.sayLine(...args),
    mixer,
    loudnessAt: ({ x, z }, range) => parts.sound.nearness(x, z, range),
    obstacles: {
      forPlayer: parts.player.MONUMENTS,
      grid: parts.traffic.GAP,
      whenTileIsBuilt: parts.districtBuild.tileHooks,
      isInOldTown: (x, z) => parts.districts.inCore(x, z),
      tileKey: (x, z) => parts.districts.tileKey(x, z),
    },
  });
  street.run(() => parts.loop.cityTime);
  streetPeople = {
    get asking() {
      return street.isAsking;
    },
    kit: { ...kit, talk },
    shapes: { rod: kit.shapes.rod, ball: kit.shapes.round, cube: parts.renderer.cube },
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
