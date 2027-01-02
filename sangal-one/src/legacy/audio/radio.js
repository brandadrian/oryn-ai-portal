// SANGAL ONE · Connects the car radio (src/audio/radio.ts) with the former scripts
import { parts } from '../parts.js';
import { RadioControls } from '../../app/audio/radio-controls';
import { Radio } from '../../audio/radio';
import { content } from '../core/loaded-data.js';
import { game } from '../core/state.js';

export let radio, STATIONS;
let controls;

export const setStation = (number) => controls.tuneTo(number);

/** `isSilent`: a menu is open or the vehicle has no radio. */
export const radioTick = (isSilent) => radio.update(Boolean(game.ride) && !isSilent);

export function setup() {
  STATIONS = content.radio.stations;
  radio = new Radio(parts.sound.mixer, STATIONS, parts.sound.memory.station(STATIONS.length));
  controls = new RadioControls(radio, parts.sound.memory, content.radio, {
    announce: parts.vehicles.say,
    canTune: () => Boolean(game.drive) && !parts.guide.archive.open && document.getElementById('big').hidden,
  });
}
