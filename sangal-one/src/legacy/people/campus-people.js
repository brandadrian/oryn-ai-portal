// SANGAL ONE · The people on the terrace of the university: the sales guy, Jakob and three students are invented,
// the lady at the lectern is a friendly parody. Where her sentences come from: docs/assets/sources/QUELLEN.md
// Thin adapter: the rules are in src/domain/people, the figures in src/world/people/seminar, the scene in src/app/people/seminar.ts
import { Seminar } from '../../app/people/seminar';
import { stageObstacles } from '../../domain/people/seminar-stage';
import { createSeminarFigures } from '../../world/people/seminar/seminar-figure';
import { createNoSignalScreen, drawSeminarStage } from '../../world/places/university/seminar-stage';
import { loadVoice, sayVoice } from '../audio/voices.js';
import { landmark } from '../city/district-build.js';
import { districts } from '../city/districts.js';
import { content } from '../core/loaded-data.js';
import { LEVEL } from '../core/quality/levels.js';
import { C, S } from '../core/renderer.js';
import { game } from '../core/state.js';
import { archive } from '../ui/guide.js';
import { info } from '../ui/info.js';
import { settings } from '../ui/settings.js';
import { starting } from '../ui/start.js';
import { shadow } from './people.js';
import { bubbles, speak } from './reactions.js';

export let campusCast;

export function setup() {
  const { people, stage } = content.campusPeople;
  const hasDetail = LEVEL !== 'niedrig';
  const seminar = new Seminar(people, stage, {
    hasDetail,
    now: () => performance.now(),
    player: () => game,
    camera: () => C.position,
    groundAt: (x, z) => game.ground(x, z),
    isStageLoaded: () => Boolean(districts.tiles.get(stage.tile)?.group),
    isCovered: () =>
      starting || !document.getElementById('big').hidden || archive.open || settings.open || info.open,
    createFigure: createSeminarFigures({
      hasDetail,
      addToScene: (object) => S.add(object),
      addShadow: (...args) => shadow(...args),
    }),
    bubbles: () => bubbles,
    showBubble: (owner, text) => speak(owner, text),
    loadVoice: (voice) => loadVoice(voice),
    sayVoice: (voice, { x, z }, range) => sayVoice(voice, x, z, range),
    random: Math.random,
  });

  let screen = null;
  landmark(stage.tile, (tile, group, batch) => {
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
