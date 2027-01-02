// SANGAL ONE · The Magenbrot crier on Marktplatz and the chestnut seller at the station (FR-137)
// Rules: src/domain/people, figures and stalls: src/world/people/market-caller.ts
import type { Group } from 'three';
import { parts } from '../parts';
import { showBubble } from '../../people/speech-bubbles';
import type { MarketCallersContent } from '../../../content/schemas/market-callers';
import { ChestnutBag } from '../../../domain/people/chestnut-bag';
import { MarketCaller } from '../../../domain/people/market-caller';
import { addObstacles } from '../../../domain/people/pipo-place';
import { standLayout, type Spot } from '../../../domain/people/stand-layout';
import { ChoiceQuestion } from '../../../ui/choice/choice-question';
import {
  callerPose,
  createCallerFigure,
  createChestnutBag,
  createStall,
  type CallerKind,
} from '../../../world/people/market-caller';
import { content } from '../core/loaded-data';
import { game } from '../core/state';
import { isAnyWindowOpen } from '../open-windows';

const SHOW_DISTANCE = 95;
const BUBBLE_MS = 2800;
const CALL_SECONDS = 2.2;
/** Circles that block the counter and the seller: right, front, radius in metres. */
const BLOCKS = [
  [-0.75, 0.25, 0.48],
  [0, 0.25, 0.48],
  [0.75, 0.25, 0.48],
  [0, -0.35, 0.35],
] as const;
const SELLER_BEHIND = -0.35;

let sellers: ((seconds: number) => void)[] = [];

/** One call for every picture of the game. */
export function updateMarketCallers(seconds: number): void {
  for (const step of sellers) step(seconds);
}

function block(points: readonly (Spot & { radius: number })[], middle: Spot): void {
  parts.player.MONUMENTS.push(...points.map(({ x, z, radius }): [number, number, number] => [x, z, radius]));
  if (parts.districts.inCore(middle.x, middle.z)) {
    addObstacles(parts.traffic.GAP, middle, points);
    return;
  }
  parts.districtBuild.tileHooks.push((tile, phase) => {
    if (phase && tile.key === parts.districts.tileKey(middle.x, middle.z))
      tile.trunks.push(...points.map(({ x, z, radius }): [number, number, number] => [x, z, radius]));
  });
}

function createSeller(kind: CallerKind, data: MarketCallersContent['magenbrot']) {
  const { kit, plainFace } = parts.streetPeople.streetPeople;
  const { pointAt } = standLayout(data, Math.PI - data.facing);
  const stall = createStall(
    { parts: kit.parts, shapes: parts.stand.standShapes, paint: parts.renderer.tex },
    kind,
    data.sign,
  );
  const figure = createCallerFigure(kit, plainFace, kind);
  parts.renderer.S.add(stall);
  block(
    BLOCKS.map(([right, front, radius]) => ({ ...pointAt(right, front), radius })),
    data,
  );
  const place = pointAt(0, SELLER_BEHIND);
  let clock = 0;
  let callingLeft = 0;
  const caller = new MarketCaller({
    calls: data.calls.length,
    range: data.range,
    pause: data.pause,
    random: Math.random,
    call: (index) => {
      const line = data.calls[index];
      if (!line) return;
      callingLeft = CALL_SECONDS;
      showBubble(parts.reactions.bubbles, figure.stand, line.text, BUBBLE_MS);
      void parts.voices.sayVoice(line.voice, place.x, place.z, data.range);
    },
  });

  return (seconds: number): void => {
    const distance = Math.hypot(data.x - game.x, data.z - game.z);
    stall.visible = figure.group.visible = distance < SHOW_DISTANCE;
    caller.update({ distance, canCall: !isAnyWindowOpen() && !parts.voices.isSomebodySpeaking() }, seconds);
    if (!stall.visible) return;
    clock += seconds;
    callingLeft = Math.max(0, callingLeft - seconds);
    stall.position.set(data.x, game.ground(data.x, data.z), data.z);
    stall.rotation.y = data.facing;
    figure.group.position.set(place.x, game.ground(place.x, place.z), place.z);
    figure.group.rotation.y = data.facing;
    kit.bend(figure, callerPose(clock, callingLeft > 0), seconds);
  };
}

function heroArm(): Group {
  const arm = parts.people.hero.limbs[1]?.arm;
  if (!arm) throw new Error('The player has no right arm');
  return arm;
}

/** Buying with E or the button, like at the sausage stand, then eating from the bag. */
function createChestnutSale(data: MarketCallersContent['maroni']) {
  const { kit } = parts.streetPeople.streetPeople;
  const counter = standLayout(data, Math.PI - data.facing).pointAt(0, 1.1);
  const bag = createChestnutBag(kit.parts, parts.stand.standShapes);
  bag.visible = false;
  const chestnuts = new ChestnutBag();
  const { label, key, text } = data.question;
  const question = new ChoiceQuestion({
    label,
    options: [{ id: 'buy', key, text }],
    onPick: () => {
      question.open = false;
      chestnuts.buy();
    },
  });

  return (seconds: number): void => {
    const wasEating = chestnuts.isEating;
    chestnuts.update(seconds, game.drive);
    question.open = chestnuts.canBuy({
      distance: Math.hypot(counter.x - game.x, counter.z - game.z),
      isDriving: game.drive,
      isBusy: isAnyWindowOpen() || parts.streetPeople.streetPeople.isAsking,
    });
    const { isEating } = chestnuts;
    bag.visible = isEating;
    if (!isEating && !wasEating) return;
    const arm = heroArm();
    if (bag.parent !== arm) arm.add(bag);
    const bite = Math.max(0, Math.sin(chestnuts.left * 1.6) - 0.4) / 0.6;
    arm.rotation.x = isEating ? -0.75 - 1.1 * bite : 0;
    arm.rotation.z = isEating ? 0.1 + 0.35 * bite : 0;
  };
}

export function setup(): void {
  const data = content.marketCallers;
  sellers = [
    createSeller('magenbrot', data.magenbrot),
    createSeller('maroni', data.maroni),
    createChestnutSale(data.maroni),
  ];
}
