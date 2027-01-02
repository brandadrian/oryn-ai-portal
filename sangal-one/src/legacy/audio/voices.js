// SANGAL ONE · Connects the spoken lines (src/audio/voices.ts) with the former scripts
import { Voices } from '../../audio/voices';
import { content } from '../core/loaded-data.js';
import { game } from '../core/state.js';
import { archive } from '../ui/guide.js';
import { info } from '../ui/info.js';
import { settings } from '../ui/settings.js';
import { starting } from '../ui/start.js';
import { mixer } from './sound.js';

const UPDATE_MS = 90;
const FOLDER = 'assets/voices/';

let voices;

export const loadVoice = (id) => voices.load(id);

/** `at` returns the current place [x, z] of a moving figure. */
export function sayVoice(id, x, z, range = 30, destination, at) {
  const follow = at && (() => toPoint(at()));
  return voices.say(id, { x, z }, { range, destination, follow });
}

/** Speaks a displayed line if there is a file for it. Returns false otherwise. */
export function sayLine(text, x, z, range, at) {
  const id = content.voices[text];
  if (!id) return false;
  sayVoice(id, x, z, range, undefined, at);
  return true;
}

const toPoint = ([x, z]) => ({ x, z });

const isPaused = () =>
  starting ||
  archive.open ||
  settings.open ||
  info.open ||
  !document.getElementById('big').hidden ||
  document.hidden;

export function setup() {
  const listener = () => ({ x: game.x, z: game.z, heading: game.a });
  voices = new Voices(mixer, { listener, isPaused }, FOLDER);
  setInterval(() => voices.update(), UPDATE_MS);
}
