// SANGAL ONE · Bratwurst with or without mustard. Wurst-Trudi sells them like a teller of fairy tales and runs after whoever wants mustard
// Rules: src/app/people/mustard-stands.ts and src/domain
import { parts } from '../../parts';
import { MustardStands, type MustardWorld, type Stand } from '../../../people/mustard-stands';
import { standLayout, type Spot } from '../../../../domain/people/stand-layout';
import { createHungryGuest, waitingPose } from '../../../../world/people/hungry-guest';
import { ChoiceQuestion } from '../../../../ui/choice/choice-question';
import { createBratwurst, createStandGroup } from '../../../../world/people/mustard-props';
import { content } from '../../core/loaded-data';
import { game } from '../../core/state';
import { isAnyWindowOpen } from '../../open-windows';

export let mustard: MustardStands;

const BLOCK_RADIUS = 0.62;
/** Parts of the counter that block the way, in metres from its middle */
const BLOCKS = [-0.8, 0, 0.8];
const GUEST_RADIUS = 0.35;
const VOICE_RANGE = 45;
const STANDING_ROOM = 0.24;

function blockAt(stand: Stand, points: readonly Spot[], radius: number): void {
  const posts = points.map(({ x, z }): [number, number, number] => [x, z, radius]);
  if (parts.districts.inCore(stand.x, stand.z)) {
    (parts.trees.collisions as [number, number, number][]).push(...posts);
    return;
  }
  parts.districtBuild.tileHooks.push((tile, phase) => {
    if (phase && tile.key === parts.districts.tileKey(stand.x, stand.z)) tile.trunks.push(...posts);
  });
}

const createStand: MustardWorld['createStand'] = (entry) => {
  const tools = {
    parts: parts.streetPeople.streetPeople.kit.parts,
    shapes: parts.stand.standShapes,
    paint: parts.renderer.tex,
  };
  const layout = standLayout(entry, entry.facing);
  const group = createStandGroup(tools, entry, content.mustard.menuBoard);
  parts.renderer.S.add(group);
  const stand = { ...entry, group, ...layout };
  blockAt(
    stand,
    BLOCKS.map((offset) => stand.pointAt(offset, 0)),
    BLOCK_RADIUS,
  );
  return stand;
};

const createGuest: MustardWorld['createGuest'] = (stands) => {
  const { guest } = content.mustard;
  const stand = stands.find(({ butcher }) => butcher === guest.stand);
  if (!stand) throw new Error(`There is no stand of ${guest.stand} for ${guest.name}`);
  const { kit, plainFace } = parts.streetPeople.streetPeople;
  const figure = createHungryGuest(kit, plainFace);
  const place = stand.pointAt(guest.right, guest.front);
  // Turned half to the street and half to the grill
  figure.group.rotation.y = stand.turn + 0.5;
  blockAt(stand, [place], GUEST_RADIUS);
  let seconds = 0;
  return {
    stand,
    place,
    figure,
    update: (dt) => {
      seconds += dt;
      kit.bend(figure, waitingPose(seconds), dt);
      figure.group.position.set(place.x, game.ground(place.x, place.z), place.z);
    },
  };
};

function playSizzle(withMustard: boolean): void {
  const studio = parts.sound.mixer.playing;
  if (!studio) return;
  const { effects, now: at } = studio;
  effects.burst({ filter: 'highpass', hertz: 5200, at, seconds: 0.35, volume: 0.05 });
  if (withMustard)
    effects.burst({
      filter: 'bandpass',
      hertz: 700,
      at: at + 0.25,
      seconds: 0.22,
      volume: 0.11,
      resonance: 3,
    });
}

function createQuestion(pick: (withMustard: boolean) => void): ChoiceQuestion<'plain' | 'mustard'> {
  const { question } = content.mustard;
  return new ChoiceQuestion({
    label: question.label,
    options: [
      { id: 'plain', ...question.plain },
      { id: 'mustard', ...question.mustard },
    ],
    onPick: (kind) => {
      pick(kind === 'mustard');
    },
  });
}

function heroArm(): ReturnType<MustardWorld['heroArm']> {
  const [left] = parts.people.hero.limbs;
  if (!left) throw new Error('The player has no arm');
  return left.arm;
}

export function setup(): void {
  const { kit } = parts.streetPeople.streetPeople;
  mustard = new MustardStands({
    content: content.mustard,
    player: () => {
      const isDriving = game.drive;
      return { x: game.x, z: game.z, inVehicle: isDriving, isDriving };
    },
    isFree: (x, z) => parts.traffic.gapAt(x, z) > STANDING_ROOM && !parts.player.hit(x, z),
    groundAt: (x, z) => game.ground(x, z),
    createStand,
    createGuest,
    createTrudi: () => parts.wurstTrudi.createTrudi(),
    createBratwurst: () => createBratwurst(kit.parts, parts.stand.standShapes),
    createChoice: createQuestion,
    isCovered: isAnyWindowOpen,
    isAsking: () => parts.streetPeople.streetPeople.isAsking,
    heroArm,
    talk: kit.talk,
    sayLine: (line, at) => {
      parts.voices.sayLine(line, ...at(), VOICE_RANGE, at);
    },
    playSizzle,
    random: Math.random,
  });
}
