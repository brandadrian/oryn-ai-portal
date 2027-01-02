// SANGAL ONE · Connects the car radio (src/audio/radio.ts) with the game
import { parts } from '../parts';
import { RadioControls } from '../../audio/radio-controls';
import { Radio } from '../../../audio/radio';
import { content } from '../core/loaded-data';
import { game } from '../core/state';
import { isGuideOpen, isMapOpen } from '../open-windows';

export let radio: Radio;

/** `isSilent`: a menu is open or the vehicle has no radio. */
export function radioTick(isSilent: boolean): void {
  radio.update(Boolean(game.ride) && !isSilent);
}

export function setup(): void {
  const { stations } = content.radio;
  const { mixer, memory } = parts.sound;
  radio = new Radio(mixer, stations, memory.station(stations.length));
  new RadioControls(radio, memory, content.radio, {
    announce: (text) => {
      parts.vehicles.say(text);
    },
    canTune: () => game.drive && !isGuideOpen() && !isMapOpen(),
  });
}
