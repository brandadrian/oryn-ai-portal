// SANGAL ONE · Bratwurst with or without mustard. Wurst-Trudi sells them like a teller of fairy tales and runs after whoever wants mustard
// Thin adapter: the rules are in src/app/people/mustard-stands.ts and src/domain
import { parts } from '../../parts.js';
import { MustardStands } from '../../../app/people/mustard-stands';
import { standLayout } from '../../../domain/people/stand-layout';
import { createBratwurst, createStandGroup } from '../../../world/people/mustard-props';
import { content } from '../../core/loaded-data.js';
import { game } from '../../core/state.js';

export let mustard;

const BLOCK_RADIUS = 0.62;

function blockCounter(stand) {
  const points = [-0.8, 0, 0.8].map((offset) => stand.pointAt(offset, 0));
  if (parts.districts.inCore(stand.x, stand.z)) {
    for (const point of points) parts.trees.collisions.push([point.x, point.z, BLOCK_RADIUS]);
    return;
  }
  parts.districtBuild.tileHooks.push((tile, phase) => {
    if (!phase || tile.key !== parts.districts.tileKey(stand.x, stand.z)) return;
    for (const point of points) tile.trunks.push([point.x, point.z, BLOCK_RADIUS]);
  });
}

function playSizzle(withMustard) {
  if (!parts.sound.playing()) return;
  const now = parts.sound.audio.currentTime;
  parts.sound.burst(parts.sound.sfxBus, now, 0.35, 0.05, 'highpass', 5200);
  if (withMustard) parts.sound.burst(parts.sound.sfxBus, now + 0.25, 0.22, 0.11, 'bandpass', 700, 3);
}

export function setup() {
  const { parts: figureParts, talk } = parts.streetPeople.streetPeople.kit;
  const shapes = { cube: parts.renderer.cube, rod: parts.stand.standRod, ball: parts.stand.standBall };
  const paint = (width, height, draw) => parts.renderer.tex(width, height, draw);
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
    isFree: (x, z) => parts.traffic.gapAt(x, z) > 0.24 && !parts.player.hit(x, z),
    groundAt: (x, z) => game.ground(x, z),
    createStand(entry) {
      const layout = standLayout(entry, entry.facing);
      const group = createStandGroup({ parts: figureParts, shapes, paint }, entry, menuBoard);
      parts.renderer.S.add(group);
      const stand = { ...entry, group, ...layout };
      blockCounter(stand);
      return stand;
    },
    createTrudi: parts.wurstTrudi.createTrudi,
    createBratwurst: () => createBratwurst(figureParts, shapes),
    createChoice: (pick) =>
      parts.choice.createChoice({
        label: question.label,
        options: [
          { id: 'plain', ...question.plain },
          { id: 'mustard', ...question.mustard },
        ],
        onPick: (kind) => pick(kind === 'mustard'),
      }),
    isCovered: () =>
      Boolean(game.drive) ||
      parts.start.starting ||
      !document.getElementById('big').hidden ||
      parts.guide.archive.open ||
      parts.info.info.open ||
      parts.settings.settings.open,
    isAsking: () => parts.streetPeople.streetPeople.asking,
    heroArm: () => parts.people.hero.limbs[0].arm,
    talk,
    sayLine: (line, at) => parts.voices.sayLine(line, ...at(), 45, at),
    playSizzle,
    random: Math.random,
  });
}
