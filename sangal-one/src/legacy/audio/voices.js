// SANGAL ONE · Connects the spoken lines (src/audio/voices.ts) with the former scripts
import { parts } from '../parts.js';
import { Voices } from '../../audio/voices';
import { content } from '../core/loaded-data.js';
import { game } from '../core/state.js';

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
  parts.start.starting ||
  parts.guide.archive.open ||
  parts.settings.settings.open ||
  parts.info.info.open ||
  !document.getElementById('big').hidden ||
  document.hidden;

export function setup() {
  const listener = () => ({ x: game.x, z: game.z, heading: game.a });
  voices = new Voices(parts.sound.mixer, { listener, isPaused }, FOLDER);
  setInterval(() => voices.update(), UPDATE_MS);
}
