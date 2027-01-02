import type { BufferGeometry, Material, Object3D } from 'three';
import type { StreetPeopleContent } from '../../content/schemas/street-people';
import type { TalkContent } from '../../content/schemas/talk';
import type { ScooterMixer } from '../../audio/scooter-sounds';
import { speak, type VoiceWorld } from '../../audio/voice-synth';
import type { ManSpace } from '../../domain/people/asking-man-path';
import type { SoundedLine } from '../../domain/people/pipo-rules';
import type { Point } from '../../shared/geometry';
import type { StreetKit } from '../../world/people/pipo';
import type { ObstacleLists } from './pipo-obstacles';
import type { Bubble } from './speech-bubbles';

/** How far a voice can be heard, in metres. */
const VOICE_RANGE = { pipo: 40, mann: 30 };

export type Place3 = Point & { y: number };

/** Everything that Pipo and the man who asks for a franc need from the game. */
export interface StreetWorld extends ManSpace {
  content: StreetPeopleContent;
  pipoLines: TalkContent['pipo'];
  kit: StreetKit;
  /** The face shape that all figures share and the picture of the faces. */
  face: [BufferGeometry, Material];
  addToScene: (object: Object3D) => void;
  /** `heading`: 0 looks north (-z). `y` is the height of the feet, `speed` in metres per second. */
  player: () => Place3 & { heading: number; speed: number; isDriving: boolean };
  groundAt: (x: number, z: number) => number;
  cameraDistance: (x: number, z: number) => number;
  /** A full-screen view covers the game. */
  isCovered: () => boolean;
  /** The player is neither on a bridge nor in an underpass. */
  isPlayerOnGround: () => boolean;
  /** Sound is off, or the browser already allows it. */
  isSoundReady: () => boolean;
  /** Pipo's usual call waits, because of the greeting at the start. */
  isHelloHeld: () => boolean;
  /** The rescue helicopter while it flies. */
  helicopter: () => Place3 | null;
  bubbles: () => readonly Bubble[];
  /** Plays the recording of a line, `at` follows the speaker. Returns false if there is none. */
  sayLine: (text: string, x: number, z: number, range: number, at?: () => [number, number]) => boolean;
  mixer: Omit<ScooterMixer, 'isPhone'>;
  /** 1 next to the player, 0 at `range` metres. */
  loudnessAt: (place: Point, range: number) => number;
  obstacles: ObstacleLists;
}

/** Speaks a line at a place, with the made-up voice of `who` if there is no recording. */
export function speakLine(
  world: StreetWorld,
  who: 'pipo' | 'mann',
  line: SoundedLine,
  place: Point,
  follow?: () => [number, number],
): void {
  const { mixer } = world;
  if (world.sayLine(line.text, place.x, place.z, VOICE_RANGE[who], follow)) return;
  const voice: VoiceWorld = {
    isPlaying: mixer.isPlaying,
    context: mixer.context,
    gainNode: (volume) => mixer.gainNode(volume, mixer.effects()),
    output: mixer.effects,
    listener: () => {
      const { x, z, heading } = world.player();
      return { x, z, angle: heading };
    },
  };
  speak(voice, who, line.sound, place.x, place.z);
}
