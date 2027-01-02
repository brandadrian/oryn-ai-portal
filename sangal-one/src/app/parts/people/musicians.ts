// SANGAL ONE · Street musicians: figure, music, listeners and what they say (FR-113)
// Rules: src/domain/people/musician.ts, music: src/domain/music, figures: src/world/people/street-musician.ts
import { parts } from '../parts';
import { blockPlace } from '../../people/pipo-obstacles';
import { showBubble } from '../../people/speech-bubbles';
import { StreetInstrument } from '../../../audio/street-instrument';
import type { MusicianContent } from '../../../content/schemas/street-musicians';
import { placeVoice } from '../../../domain/audio/loudness';
import { playTune } from '../../../domain/music/tune';
import { musicLoudness, MusicianRules, type MusicianLine } from '../../../domain/people/musician';
import { createListener, createMusician } from '../../../world/people/street-musician';
import { content } from '../core/loaded-data';
import { game } from '../core/state';

const SHOW_DISTANCE = 95;
/** Listeners only come and go while the player is too far away to see it. */
const CHANGE_DISTANCE = 40;
const VOICE_RANGE = 25;
const LINE_MS = 4000;
const LONGEST_STEP = 0.1;
const HAT_SECONDS = 2;
const CLAP_SECONDS = 2.5;

interface Place {
  x: number;
  z: number;
}

function createListeners(data: MusicianContent, inFront: (x: number, z: number) => Place) {
  const { kit, plainFace } = parts.streetPeople.streetPeople;
  return data.listeners.map((look) => ({
    ...createListener(kit, plainFace, kit.bend, look),
    ...inFront(look.x, look.z),
  }));
}

/** Nobody walks through him and his case. */
function block(musician: Place, instrumentCase: Place): void {
  blockPlace(
    {
      forPlayer: parts.player.MONUMENTS,
      grid: parts.traffic.GAP,
      whenTileIsBuilt: parts.districtBuild.tileHooks,
      isInOldTown: (x, z) => parts.districts.inCore(x, z),
      tileKey: (x, z) => parts.districts.tileKey(x, z),
    },
    musician,
    instrumentCase,
  );
}

/** The music of one musician, heard from where he sits. */
function createMusic(data: MusicianContent, tunes: readonly ReturnType<typeof playTune>[]) {
  const instrument = new StreetInstrument(data.instrument);
  const silence = () => {
    const { studio } = parts.sound.mixer;
    if (studio) instrument.silence(studio);
  };
  const hear = (rules: MusicianRules, distance: number) => {
    const { mixer } = parts.sound;
    const studio = mixer.studio;
    const notes = tunes[rules.tune]?.notes;
    if (!studio || !mixer.playing || !rules.isPlaying || !notes) {
      silence();
      return;
    }
    const isCovered = parts.radio.radio.isPlaying || parts.voices.isSomebodySpeaking();
    const gain = musicLoudness(distance, isCovered);
    const { pan } = placeVoice(data, { x: game.x, z: game.z, heading: game.a }, SHOW_DISTANCE);
    instrument.play(studio, notes, rules.elapsed, gain, pan);
  };
  return { hear, silence };
}

function createStand(data: MusicianContent) {
  const { kit, plainFace } = parts.streetPeople.streetPeople;
  const musician = createMusician(kit, plainFace, kit.bend, data);
  parts.renderer.S.add(musician.things);
  const sin = Math.sin(data.facing);
  const cos = Math.cos(data.facing);
  const inFront = (x: number, z: number) => ({
    x: data.x + x * cos + z * sin,
    z: data.z - x * sin + z * cos,
  });
  const listeners = createListeners(data, inFront);
  block(data, inFront(0, 0.95));
  const tunes = data.tunes.map(playTune);
  const music = createMusic(data, tunes);
  let hatLeft = 0;
  let clapLeft = 0;
  let present = listeners.length;
  const say = (line: MusicianLine) => {
    const text = data.lines[line];
    showBubble(parts.reactions.bubbles, musician.figure.stand, text, LINE_MS);
    parts.voices.sayLine(text, data.x, data.z, VOICE_RANGE);
    if (line === 'tuneEnd') hatLeft = HAT_SECONDS;
  };
  const rules = new MusicianRules(
    tunes.map((tune) => tune.seconds),
    data.pauseSeconds,
    say,
  );

  return (seconds: number): void => {
    const distance = Math.hypot(data.x - game.x, data.z - game.z);
    const isShown = distance < SHOW_DISTANCE;
    musician.figure.group.visible = musician.things.visible = isShown;
    listeners.forEach(({ figure }, i) => (figure.group.visible = isShown && i < present));
    // A menu is open: the clock stands still and the music stops
    if (!seconds) {
      music.silence();
      return;
    }
    const wasPlaying = rules.isPlaying;
    rules.step(seconds, { distance, canSpeak: !parts.voices.isSomebodySpeaking() });
    if (wasPlaying && !rules.isPlaying) {
      clapLeft = CLAP_SECONDS;
      const isUnseen = distance > CHANGE_DISTANCE;
      if (isUnseen) present = Math.max(2, listeners.length - (rules.tune % 2));
    }
    music.hear(rules, distance);
    if (!isShown) return;
    hatLeft = Math.max(0, hatLeft - seconds);
    clapLeft = Math.max(0, clapLeft - seconds);
    musician.place(data.x, game.ground(data.x, data.z), data.z, data.facing);
    musician.animate(seconds, rules.isPlaying, hatLeft > 0);
    for (const listener of listeners) {
      const { figure, x, z } = listener;
      figure.group.position.set(x, game.ground(x, z), z);
      figure.group.rotation.y = Math.atan2(data.x - x, data.z - z);
      listener.animate(seconds, clapLeft > 0);
    }
  };
}

export function setup(): void {
  const stands = content.streetMusicians.map(createStand);
  if (!stands.length) return;
  // Not there until the game loop has started
  const time = (): number | undefined => parts.loop.cityTime;
  let last: number | null = null;
  const next = () => {
    requestAnimationFrame(next);
    const now = time();
    if (now === undefined) return;
    const seconds = Math.max(0, Math.min(LONGEST_STEP, last === null ? 0 : (now - last) / 1000));
    last = now;
    try {
      for (const step of stands) step(seconds);
    } catch (error) {
      console.error(error);
    }
  };
  requestAnimationFrame(next);
}
