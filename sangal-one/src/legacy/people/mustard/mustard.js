// SANGAL ONE · Bratwurst with or without mustard. Wurst-Trudi sells them like a teller of fairy tales and runs after whoever wants mustard
// Thin adapter: the rules are in src/app/people/mustard-stands.ts and src/domain
import { MustardStands } from '../../../app/people/mustard-stands';
import { standLayout } from '../../../domain/people/stand-layout';
import { createBratwurst, createStandGroup } from '../../../world/people/mustard-props';
import { audio, burst, playing, sfxBus } from '../../audio/sound.js';
import { sayLine } from '../../audio/voices.js';
import { inCore, tileKey } from '../../city/districts.js';
import { tileHooks } from '../../city/district-build.js';
import { collisions } from '../../city/trees.js';
import { content } from '../../core/loaded-data.js';
import { S, cube, tex } from '../../core/renderer.js';
import { game } from '../../core/state.js';
import { gapAt } from '../../traffic/traffic.js';
import { archive } from '../../ui/guide.js';
import { createChoice } from '../../ui/choice.js';
import { info } from '../../ui/info.js';
import { settings } from '../../ui/settings.js';
import { starting } from '../../ui/start.js';
import { hero } from '../people.js';
import { hit } from '../player.js';
import { streetPeople } from '../street-people.js';
import { standBall, standRod } from './stand.js';
import { createTrudi } from './wurst-trudi.js';

export let mustard;

const BLOCK_RADIUS = 0.62;

function blockCounter(stand) {
  const points = [-0.8, 0, 0.8].map((offset) => stand.pointAt(offset, 0));
  if (inCore(stand.x, stand.z)) {
    for (const point of points) collisions.push([point.x, point.z, BLOCK_RADIUS]);
    return;
  }
  tileHooks.push((tile, phase) => {
    if (!phase || tile.key !== tileKey(stand.x, stand.z)) return;
    for (const point of points) tile.trunks.push([point.x, point.z, BLOCK_RADIUS]);
  });
}

function playSizzle(withMustard) {
  if (!playing()) return;
  const now = audio.currentTime;
  burst(sfxBus, now, 0.35, 0.05, 'highpass', 5200);
  if (withMustard) burst(sfxBus, now + 0.25, 0.22, 0.11, 'bandpass', 700, 3);
}

export function setup() {
  const { parts, talk } = streetPeople.kit;
  const shapes = { cube, rod: standRod, ball: standBall };
  const paint = (width, height, draw) => tex(width, height, draw);
  const player = () => ({
    x: game.x,
    z: game.z,
    inVehicle: Boolean(game.drive),
    isDriving: Boolean(game.drive),
  });
  const { menuBoard, question } = content.mustard;
  mustard = new MustardStands({
    content: content.mustard,
    player,
    isFree: (x, z) => gapAt(x, z) > 0.24 && !hit(x, z),
    groundAt: (x, z) => game.ground(x, z),
    createStand(entry) {
      const layout = standLayout(entry, entry.facing);
      const group = createStandGroup({ parts, shapes, paint }, entry, menuBoard);
      S.add(group);
      const stand = { ...entry, group, ...layout };
      blockCounter(stand);
      return stand;
    },
    createTrudi,
    createBratwurst: () => createBratwurst(parts, shapes),
    createChoice: (pick) =>
      createChoice({
        label: question.label,
        options: [
          { id: 'plain', ...question.plain },
          { id: 'mustard', ...question.mustard },
        ],
        onPick: (kind) => pick(kind === 'mustard'),
      }),
    isCovered: () =>
      Boolean(game.drive) ||
      starting ||
      !document.getElementById('big').hidden ||
      archive.open ||
      info.open ||
      settings.open,
    isAsking: () => streetPeople.asking,
    heroArm: () => hero.limbs[0].arm,
    talk,
    sayLine: (line, at) => sayLine(line, ...at(), 45, at),
    playSizzle,
    random: Math.random,
  });
}
