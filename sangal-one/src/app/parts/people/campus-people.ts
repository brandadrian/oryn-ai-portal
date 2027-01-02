// SANGAL ONE · The people on the terrace of the university: the sales guy, Jakob and three students are invented,
// the lady at the lectern is a friendly parody. Where her sentences come from: docs/assets/sources/QUELLEN.md
// Rules: src/domain/people, figures: src/world/people/seminar, scene: src/app/people/seminar.ts
import type { Camera, MeshBasicMaterial } from 'three';
import { parts } from '../parts';
import { Seminar } from '../../people/seminar';
import type { DistrictMap } from '../../../domain/city/district-map';
import { stageObstacles } from '../../../domain/people/seminar-stage';
import { createSeminarFigures } from '../../../world/people/seminar/seminar-figure';
import { createNoSignalScreen, drawSeminarStage } from '../../../world/places/university/seminar-stage';
import { content } from '../core/loaded-data';
import { game } from '../core/state';
import { isAnyWindowOpen } from '../open-windows';

export let seminar: Seminar;

function createSeminar(): Seminar {
  const { people, stage } = content.campusPeople;
  const hasDetail = parts.levels.LEVEL !== 'niedrig';
  return new Seminar(people, stage, {
    hasDetail,
    now: () => performance.now(),
    player: () => game,
    camera: () => (parts.renderer.C as Camera).position,
    groundAt: (x, z) => game.ground(x, z),
    isStageLoaded: () => {
      const tile = (parts.districts.districts as DistrictMap).tiles.get(stage.tile);
      return tile !== undefined && 'group' in tile && Boolean(tile.group);
    },
    isCovered: isAnyWindowOpen,
    createFigure: createSeminarFigures({
      hasDetail,
      addToScene: (object) => parts.renderer.S.add(object),
      addShadow: parts.people.shadow,
    }),
    bubbles: () => parts.reactions.bubbles,
    showBubble: (owner, text) => {
      parts.reactions.speak(owner, text);
    },
    loadVoice: (voice) => {
      void parts.voices.loadVoice(voice);
    },
    sayVoice: (voice, { x, z }, range) => parts.voices.sayVoice(voice, x, z, range),
    random: Math.random,
  });
}

function buildStage(): void {
  const { people, stage } = content.campusPeople;
  let screen: MeshBasicMaterial | null = null;
  parts.districtBuild.landmark(
    stage.tile,
    (tile: { trunks: [number, number, number][] }, _group: unknown, batch) => {
      screen ??= createNoSignalScreen(stage.screenText);
      drawSeminarStage(batch, stage, screen);
      for (const { place, radius } of stageObstacles(stage, people))
        tile.trunks.push([place.x, place.z, radius]);
    },
  );
}

export function setup(): void {
  seminar = createSeminar();
  buildStage();
  // Runs with the player, once per picture
  const before = game.heroStep;
  game.heroStep = (seconds) => {
    before(seconds);
    seminar.update(seconds);
  };
}
