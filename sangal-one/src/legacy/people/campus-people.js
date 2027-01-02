// SANGAL ONE · The people on the terrace of the university: the sales guy, Jakob and three students are invented,
// the lady at the lectern is a friendly parody. Where her sentences come from: docs/assets/sources/QUELLEN.md
// Thin adapter: the rules are in src/domain/people, the figures in src/world/people/seminar, the scene in src/app/people/seminar.ts
import { parts } from '../parts.js';
import { Seminar } from '../../app/people/seminar';
import { stageObstacles } from '../../domain/people/seminar-stage';
import { createSeminarFigures } from '../../world/people/seminar/seminar-figure';
import { createNoSignalScreen, drawSeminarStage } from '../../world/places/university/seminar-stage';
import { content } from '../core/loaded-data.js';
import { game } from '../core/state.js';

export let campusCast;

export function setup() {
  const { people, stage } = content.campusPeople;
  const hasDetail = parts.levels.LEVEL !== 'niedrig';
  const seminar = new Seminar(people, stage, {
    hasDetail,
    now: () => performance.now(),
    player: () => game,
    camera: () => parts.renderer.C.position,
    groundAt: (x, z) => game.ground(x, z),
    isStageLoaded: () => Boolean(parts.districts.districts.tiles.get(stage.tile)?.group),
    isCovered: () =>
      parts.start.starting ||
      !document.getElementById('big').hidden ||
      parts.guide.archive.open ||
      parts.settings.settings.open ||
      parts.info.info.open,
    createFigure: createSeminarFigures({
      hasDetail,
      addToScene: (object) => parts.renderer.S.add(object),
      addShadow: (...args) => parts.people.shadow(...args),
    }),
    bubbles: () => parts.reactions.bubbles,
    showBubble: (owner, text) => parts.reactions.speak(owner, text),
    loadVoice: (voice) => parts.voices.loadVoice(voice),
    sayVoice: (voice, { x, z }, range) => parts.voices.sayVoice(voice, x, z, range),
    random: Math.random,
  });

  let screen = null;
  parts.districtBuild.landmark(stage.tile, (tile, group, batch) => {
    screen ??= createNoSignalScreen(stage.screenText);
    drawSeminarStage(batch, stage, screen);
    for (const { place, radius } of stageObstacles(stage, people))
      tile.trunks.push([place.x, place.z, radius]);
  });

  // Runs with the player, once per picture
  const before = game.heroStep;
  game.heroStep = (seconds) => {
    before(seconds);
    seminar.update(seconds);
  };

  const { x, z } = seminar.placeOf('sales');
  campusCast = () => ({
    cast: seminar.figures,
    speaker: seminar.speaker,
    // The sales guy is on his way when he was called
    salesPlace: [x, z],
    sendSales: (isAway) => seminar.setAway('sales', isAway),
  });
}
