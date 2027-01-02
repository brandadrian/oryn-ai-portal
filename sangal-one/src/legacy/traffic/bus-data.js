// SANGAL ONE · Bus lines and stops now live in content/2027/buses.json; this keeps the old shape for the other scripts
import { content } from '../core/loaded-data.js';

export let BUS_STOPS, BUS_LINES;
export const busDataFrom = (buses) => ({
  stops: buses.stops.map((s) => [s.name, s.x, s.z]),
  lines: buses.lines.map((l) => [l.ref, l.destination, l.colour, l.stops, l.path]),
});
export function setup() {
  const { stops, lines } = busDataFrom(content.buses);
  BUS_STOPS = stops;
  BUS_LINES = lines;
}
