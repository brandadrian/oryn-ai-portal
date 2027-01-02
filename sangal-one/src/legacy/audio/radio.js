// SANGAL ONE · Connects the car radio (src/audio/radio.ts) with the former scripts
import { RadioControls } from '../../app/audio/radio-controls';
import { Radio } from '../../audio/radio';
import { content } from '../core/loaded-data.js';
import { game } from '../core/state.js';
import { say } from '../traffic/vehicles.js';
import { archive } from '../ui/guide.js';
import { memory, mixer } from './sound.js';

export let radio;
let controls;

export const STATIONS = content.radio.stations;
export const setStation = (number) => controls.tuneTo(number);

/** `isSilent`: a menu is open or the vehicle has no radio. */
export const radioTick = (isSilent) => radio.update(Boolean(game.ride) && !isSilent);

export function setup() {
  radio = new Radio(mixer, STATIONS, memory.station(STATIONS.length));
  controls = new RadioControls(radio, memory, content.radio, {
    announce: say,
    canTune: () => Boolean(game.drive) && !archive.open && document.getElementById('big').hidden,
  });
}
