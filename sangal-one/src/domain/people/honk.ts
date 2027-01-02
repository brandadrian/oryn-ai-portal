import type { VehicleBody } from './bystander';
import type { Standing } from './clear-people';
import type { Random } from '../../shared/random';

/** Chance that the nearest person who got a fright shouts something. */
const SHOUT_CHANCE = 0.5;

/**
 * A horn: whoever stands in front of the vehicle or close by jumps away and looks at it.
 * Returns the person who shouts, or null. Random numbers: one per scared person that is not hopping, then one chance.
 */
export function honk<Person extends Standing>(
  vehicle: VehicleBody,
  people: readonly Person[],
  random: Random,
): Person | null {
  const sin = Math.sin(vehicle.a);
  const cos = Math.cos(vehicle.a);
  const { hl, hw } = vehicle.type;
  let talker: Person | null = null;
  let nearest = 99;
  for (const person of people) {
    if (!person.group.visible || person.ox === undefined) continue;
    const dx = person.group.position.x - vehicle.x;
    const dz = person.group.position.z - vehicle.z;
    const distance = Math.hypot(dx, dz);
    const ahead = dx * sin - dz * cos;
    const across = Math.abs(dx * cos + dz * sin);
    const isClose = (ahead > 0 && ahead < hl + 15 && across < hw + 3.2) || distance < hl + 4;
    if (!isClose) continue;
    if (!person.hop) person.vy = 2.3 + random();
    person.scare = 1.5;
    person.face = Math.atan2(-dx, -dz);
    if (distance < nearest) {
      nearest = distance;
      talker = person;
    }
  }
  return talker && random() < SHOUT_CHANCE ? talker : null;
}
