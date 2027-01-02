// SANGAL ONE · Pipo's «Hoi mitenand» at the start of every game (FR-137): directly if he is near, else by radio
import { parts } from '../parts';
import type { MarketCallersContent } from '../../../content/schemas/market-callers';
import { StartGreeting } from '../../../domain/people/start-greeting';
import { showRadioCaption } from '../../../ui/radio-caption';
import { content } from '../core/loaded-data';
import { game } from '../core/state';
import { isAnyWindowOpen } from '../open-windows';

const VOICE_RANGE = 30;
/** The middle and the width of what a small radio lets through. */
const RADIO_HERTZ = 1600;
const RADIO_Q = 0.9;

let greeting: StartGreeting | null = null;

export const isHelloHeld = (): boolean => greeting?.holdsHello ?? false;

export const startGreeting = (): void => greeting?.start();

/** Without a start screen the browser allows sound only after the first click or key. */
export function greetAtFirstInput(): void {
  const events = ['pointerdown', 'keydown'] as const;
  const onInput = () => {
    for (const event of events) window.removeEventListener(event, onInput, true);
    startGreeting();
  };
  for (const event of events) window.addEventListener(event, onInput, true);
}

export function updateGreeting(seconds: number): void {
  const canBeHeard =
    !isAnyWindowOpen() &&
    !parts.loading.gate.isCovering &&
    (!parts.sound.soundOn || parts.sound.playing()) &&
    !parts.voices.isSomebodySpeaking();
  greeting?.update(canBeHeard, seconds);
}

function radioOutput(): AudioNode | undefined {
  if (!parts.sound.playing()) return undefined;
  const filter = parts.sound.audio.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = RADIO_HERTZ;
  filter.Q.value = RADIO_Q;
  filter.connect(parts.sound.sfxBus);
  return filter;
}

function greet(data: MarketCallersContent['greeting']): void {
  const line = { text: data.text, sound: data.sound };
  if (parts.streetPeople.streetPeople.pipos.some((pipo) => pipo.greetStart(line))) return;
  showRadioCaption(data.caption);
  const destination = radioOutput();
  if (!destination) return;
  const follow = () => ({ x: game.x, z: game.z });
  void parts.voices.sayVoice(data.voice, game.x, game.z, VOICE_RANGE, { destination, follow });
}

export function setup(): void {
  const data = content.marketCallers.greeting;
  greeting = new StartGreeting(() => {
    greet(data);
  });
}
