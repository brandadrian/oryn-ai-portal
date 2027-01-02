// SANGAL ONE · Connects the spoken lines (src/audio/voices.ts) with the game
import { parts } from '../parts';
import { Voices, type VoiceOptions } from '../../../audio/voices';
import { content } from '../core/loaded-data';
import { game } from '../core/state';
import { isAnyWindowOpen } from '../open-windows';

const UPDATE_MS = 90;
const FOLDER = 'assets/voices/';
const USUAL_RANGE = 30;

let voices: Voices;

export const isSomebodySpeaking = (): boolean => voices.isSpeaking;

export const loadVoice = (id: string): Promise<AudioBuffer | null> => voices.load(id);

/** Frees the memory of the voices for these lines. */
export const forgetLines = (lines: readonly string[]): void => {
  voices.forget(lines.flatMap((line) => content.voices[line] ?? []));
};

/** Returns the length in seconds as soon as the voice starts, 0 if nothing can be heard. */
export const sayVoice = (
  id: string,
  x: number,
  z: number,
  range = USUAL_RANGE,
  options: Omit<VoiceOptions, 'range'> = {},
): Promise<number> => voices.say(id, { x, z }, { range, ...options });

/**
 * Speaks a displayed line if there is a file for it. Returns false otherwise.
 * `at` returns the current place [x, z] of a moving figure.
 */
export function sayLine(
  text: string,
  x: number,
  z: number,
  range: number,
  at?: () => readonly [number, number],
): boolean {
  const id = content.voices[text];
  if (!id) return false;
  const follow = at && (() => toPoint(at()));
  void sayVoice(id, x, z, range, { follow });
  return true;
}

const toPoint = ([x, z]: readonly [number, number]) => ({ x, z });

export function setup(): void {
  voices = new Voices(
    parts.sound.mixer,
    {
      listener: () => ({ x: game.x, z: game.z, heading: game.a }),
      isPaused: () => isAnyWindowOpen() || document.hidden,
    },
    FOLDER,
  );
  setInterval(() => {
    voices.update();
  }, UPDATE_MS);
}
