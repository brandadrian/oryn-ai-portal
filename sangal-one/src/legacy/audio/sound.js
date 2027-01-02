// SANGAL ONE · Connects the sounds of city, vehicles and player (src/audio) with the former scripts
import { SoundControls } from '../../app/audio/sound-controls';
import { SoundMemory } from '../../app/audio/sound-memory';
import { GameSounds } from '../../audio/game-sounds';
import { Mixer } from '../../audio/mixer';
import { playBurst, playTone } from '../../audio/play-notes';
import { nearness as nearnessAt } from '../../domain/audio/loudness';
import { content } from '../core/loaded-data.js';
import { hypot } from '../core/renderer.js';
import { game } from '../core/state.js';
import { rentalScooters } from '../traffic/scooters.js';
import { fleet, say } from '../traffic/vehicles.js';
import { hop, stride, swingLeg } from '../ui/camera.js';
import { archive } from '../ui/guide.js';
import { key } from '../ui/input.js';
import { settings } from '../ui/settings.js';
import { starting } from '../ui/start.js';
import { radioTick } from './radio.js';

const UPDATE_MS = 70;

export let mixer, memory, phone, audio, soundOn, sfxBus;
export let volume = { all: 70, sfx: 70, radio: 70 };
let sounds, controls;

export const playing = () => Boolean(mixer.playing);
export const nearness = (x, z, range) => nearnessAt(hypot(x - game.x, z - game.z), range);
export const gainNode = (value, to) => mixer.studio.createGain(value, to);

export function noiseLoop(type, hertz, resonance, to) {
  const { source, filter, gain } = mixer.studio.createNoiseLoop(type, hertz, resonance, to);
  return { s: source, b: filter, g: gain };
}

export function tone(to, wave, hertz, at, seconds, volume, o = {}) {
  const shape = {
    attack: o.a,
    release: o.r,
    isHeld: o.hold,
    detune: o.det,
    glideTo: o.to,
    glideSeconds: o.slide,
  };
  const filter = { lowpass: o.lp, lowpassTo: o.lpTo, resonance: o.q };
  playTone(audio, to, { wave, hertz, at, seconds, volume, ...shape, ...filter });
}

export function burst(to, at, seconds, volume, filter, hertz, resonance) {
  playBurst(mixer.studio.noise, to, { filter, hertz, at, seconds, volume, resonance }, Math.random);
}

export const sfxHorn = (vehicle) => sounds.horn(soundOf(vehicle.type), vehicle, vehicle === game.ride);
export const sfxDoor = () => sounds.door();
export const sfxBump = (speed) => sounds.bump(speed);
export const setVolume = (kind, value) => controls.setVolume(kind, value);
export function setSound(isOn) {
  controls.switchOn(isOn);
}

const soundOf = ({ key: kind, top, tone: pitch, standing }) => ({
  kind,
  topSpeed: top,
  tone: pitch,
  hasOwnSounds: Boolean(standing),
});

const isPaused = () => archive.open || starting || settings.open || !document.getElementById('big').hidden;

function* traffic() {
  for (const { x, z, v, ai, rail, type } of fleet) {
    if (ai && !rail) yield { x, z, speed: v, vehicle: soundOf(type) };
  }
}

const world = {
  listener: () => game,
  isPaused,
  ride: () =>
    game.ride
      ? {
          vehicle: soundOf(game.ride.type),
          speed: game.v,
          slide: game.slide,
          isPedalPressed: Boolean(key('KeyW', 'ArrowUp', 'KeyS', 'ArrowDown')),
        }
      : null,
  traffic,
  walk: () => ({ stride, swing: swingLeg, isInAir: Boolean(hop) }),
  humOwnSounds: (isOn) => rentalScooters.hum(isOn),
  ringOwnBell: () => rentalScooters.ring(),
};

function soundTick() {
  if (audio?.state !== 'running') return;
  sounds.update();
  radioTick(isPaused() || Boolean(game.ride?.type.standing));
}

export function setup() {
  phone = document.documentElement.classList.contains('touch');
  memory = new SoundMemory(localStorage);
  volume = memory.volumes(volume);
  mixer = new Mixer({ volumes: volume, isOn: memory.isOn, isSmallSpeaker: phone, random: Math.random });
  soundOn = mixer.isOn;
  mixer.whenStarted((studio) => {
    audio = studio.context;
    sfxBus = studio.effectsBus;
  });
  mixer.whenSwitched((isOn) => (soundOn = isOn));
  sounds = new GameSounds(mixer, content.sounds, world);
  controls = new SoundControls(mixer, memory, content.sounds.texts, { announce: say, hasKeyboard: !phone });
  setInterval(soundTick, UPDATE_MS);
}
