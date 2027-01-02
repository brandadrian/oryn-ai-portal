// SANGAL ONE · Bratwurst with or without mustard. Wurst-Trudi sells them like a teller of fairy tales and runs after whoever wants mustard
import * as T from 'three';
import { game } from '../../core/state.js';
import { content } from '../../core/loaded-data.js';
import { streetPeople } from '../street-people.js';
import { gapAt } from '../../traffic/traffic.js';
import { hit } from '../player.js';
import { readingSeconds } from '../../../domain/phone/phone-call';
import { CHASE, distanceBetween, enterState, startChase, updateChase } from './chase.js';
import { PI, S, atan2, cos, mat, mesh, sin, tex } from '../../core/renderer.js';
import { hero } from '../people.js';
import { buildBratwurstStand, standBall, standRod } from './stand.js';
import { inCore, tileKey } from '../../city/districts.js';
import { collisions } from '../../city/trees.js';
import { tileHooks } from '../../city/district-build.js';
import { createTrudi } from './wurst-trudi.js';
import { createChoice } from '../../ui/choice.js';
import { audio, burst, playing, sfxBus } from '../../audio/sound.js';
import { sayLine } from '../../audio/voices.js';
import { starting } from '../../ui/start.js';
import { archive } from '../../ui/guide.js';
import { info } from '../../ui/info.js';
import { settings } from '../../ui/settings.js';

export let mustard;
export function setup() {
  mustard = (() => {
    const { stands: standData, lines, question, menuBoard } = content.mustard;
    const { parts, talk } = streetPeople.kit;
    const COUNTER_REACH = 1.7;
    const EATING_SECONDS = 26;
    const NEXT_ORDER_AFTER = 8;
    const SCOLDING_SECONDS = 7;
    const CAUGHT_DISTANCE = 1.9;
    const ACTIVE_DISTANCE = 400;
    const STAND_VISIBLE = 220;
    const ASKING_DISTANCE = 7;
    /** Whoever goes further away than this is asked again next time. */
    const FORGET_DISTANCE = 12;
    const PAUSE_BETWEEN_SCOLDINGS = 4;
    const WALK_TO_COUNTER_SPEED = 1.5;
    const BLOCK_RADIUS = 0.62;

    const pickLine = (list) => list[Math.floor(Math.random() * list.length)];
    const player = () => ({ x: game.x, z: game.z, inVehicle: Boolean(game.drive) });
    const isFree = (px, pz) => gapAt(px, pz) > 0.24 && !hit(px, pz);

    function isOpen(from, to) {
      const length = distanceBetween(from, to);
      if (length > 40) return false;
      for (let along = 0.4; along < length; along += 0.4) {
        const share = along / length;
        if (!isFree(from.x + (to.x - from.x) * share, from.z + (to.z - from.z) * share)) return false;
      }
      return true;
    }

    function textPanel(width, height, pixels, paint) {
      const panel = mesh(new T.PlaneGeometry(width, height), mat(tex(pixels[0], pixels[1], paint)));
      panel.castShadow = false;
      return panel;
    }

    function createNameSign({ name, butcher }) {
      return textPanel(2.1, 0.26, [512, 64], (g, fill) => {
        fill(0, 0, 512, 64, '#fbf7ec');
        g.fillStyle = '#8e1a22';
        g.font = 'bold 40px Georgia';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(name, 150, 34);
        g.font = '20px Georgia';
        g.fillText(butcher, 388, 35);
      });
    }

    function createMenuBoard() {
      return textPanel(0.44, 0.62, [220, 310], (g, fill) => {
        fill(0, 0, 220, 310, '#23312a');
        g.fillStyle = '#f4efdf';
        g.textAlign = 'center';
        menuBoard.forEach((text, row) => {
          g.font = row < 2 ? 'bold 30px Georgia' : '22px Georgia';
          g.fillText(text, 110, 52 + row * 37);
        });
      });
    }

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

    function createStand(entry) {
      const turn = PI - entry.facing;
      const group = new T.Group();
      const model = parts();
      buildBratwurstStand(model);
      model.mesh(group);
      const sign = createNameSign(entry);
      sign.position.set(0, 1.86, 0.56);
      const menu = createMenuBoard();
      menu.position.set(0.85, 0.452, 0.62);
      menu.rotation.x = -0.12;
      group.add(sign, menu);
      group.rotation.y = turn;
      S.add(group);
      const pointAt = (right, front) => ({
        x: entry.x + right * cos(turn) + front * sin(turn),
        z: entry.z - right * sin(turn) + front * cos(turn),
      });
      const stand = {
        ...entry,
        group,
        turn,
        pointAt,
        counter: pointAt(0, 1.5),
        trudiPlace: pointAt(2.6, 0.9),
        /** From her place at the grill around the counter into the street. */
        wayOut: [pointAt(-0.2, -0.95), pointAt(1.9, -0.95), pointAt(2.6, 0.9)],
      };
      blockCounter(stand);
      return stand;
    }

    function createBratwurst() {
      const wurst = new T.Group();
      parts()
        .add(standBall, 0xb5733c, 0, 0, 0, 0.036, 0.19, 0.036)
        .add(standBall, 0xc98b45, 0, -0.055, 0.012, 0.075, 0.085, 0.07)
        .mesh(wurst);
      const mustardStripe = new T.Group();
      parts().add(standBall, 0xf2c200, 0, 0.03, 0.017, 0.016, 0.11, 0.014).mesh(mustardStripe);
      wurst.add(mustardStripe);
      wurst.rotation.x = 1.2;
      wurst.position.set(0, -0.62, 0.12);
      return { wurst, mustardStripe };
    }

    const stands = standData.map(createStand);
    const WAY_OUT_METRES =
      distanceBetween(stands[0].wayOut[0], stands[0].wayOut[1]) +
      distanceBetween(stands[0].wayOut[1], stands[0].wayOut[2]);
    const trudi = createTrudi();
    const { wurst, mustardStripe } = createBratwurst();
    const choice = createChoice({
      label: question.label,
      options: [
        { id: 'plain', ...question.plain },
        { id: 'mustard', ...question.mustard },
      ],
      onPick: (kind) => order(kind === 'mustard'),
    });
    let nearest = stands[0];
    let eatingLeft = 0;
    let chaser = null;
    let nextLineAt = 0;
    let scoldedSeconds = 0;
    let clock = 0;
    let hasAsked = false;
    /** Metres she has walked from the grill around the counter. */
    let metresOut = 0;
    let isTrudiAway = false;

    function placeOnWayOut() {
      const [grill, corner, street] = nearest.wayOut;
      const toCorner = distanceBetween(grill, corner);
      const [from, to, metres] =
        metresOut < toCorner ? [grill, corner, metresOut] : [corner, street, metresOut - toCorner];
      const share = Math.min(1, metres / distanceBetween(from, to));
      return { x: from.x + (to.x - from.x) * share, z: from.z + (to.z - from.z) * share };
    }

    function playSizzle(withMustard) {
      if (!playing()) return;
      const now = audio.currentTime;
      burst(sfxBus, now, 0.35, 0.05, 'highpass', 5200);
      if (withMustard) burst(sfxBus, now + 0.25, 0.22, 0.11, 'bandpass', 700, 3);
    }

    function order(withMustard) {
      choice.open = false;
      eatingLeft = EATING_SECONDS;
      mustardStripe.visible = withMustard;
      wurst.visible = true;
      playSizzle(withMustard);
      if (!withMustard || chaser) {
        say(Math.random() < 0.5 ? lines.praise : lines.sold);
        return;
      }
      chaser = startChase(nearest.trudiPlace, PI - trudi.figure.yaw);
      scoldedSeconds = 0;
      say(lines.noticed);
    }

    function say(list) {
      const line = pickLine(list);
      const seconds = readingSeconds(line);
      talk(trudi.figure, line, seconds * 1000);
      nextLineAt = clock + seconds + PAUSE_BETWEEN_SCOLDINGS * (0.8 + Math.random() * 0.6);
      const { position } = trudi.figure.group;
      sayLine(line, position.x, position.z, 45, () => [position.x, position.z]);
    }

    function scoldWhileChasing(dt) {
      if (distanceBetween(chaser, player()) < CAUGHT_DISTANCE) scoldedSeconds += dt;
      if (clock > nextLineAt) say(scoldedSeconds > 1.5 ? lines.caught : lines.chasing);
      if (scoldedSeconds < SCOLDING_SECONDS) return;
      mustardStripe.visible = false;
      enterState(chaser, 'walkHome');
    }

    function updateChaser(dt) {
      const before = { x: chaser.x, z: chaser.z, state: chaser.state };
      updateChase(chaser, player(), dt, { isFree, isOpen });
      if (chaser.state === 'chase') scoldWhileChasing(dt);
      if (chaser.state === 'exhausted' && before.state !== 'exhausted') say(lines.exhausted);
      const speed = dt ? distanceBetween(before, chaser) / dt : 0;
      if (chaser.state === 'notice') {
        metresOut += (WAY_OUT_METRES / CHASE.noticeSeconds) * dt;
        trudi.update(placeOnWayOut(), PI - chaser.angle, 'chase', WAY_OUT_METRES / CHASE.noticeSeconds, dt);
      } else {
        metresOut = WAY_OUT_METRES;
        trudi.update(chaser, PI - chaser.angle, chaser.state, speed, dt);
      }
      if (chaser.state === 'done') chaser = null;
    }

    function updateTrudi(dt) {
      if (distanceBetween(nearest, player()) > ACTIVE_DISTANCE) {
        chaser = null;
        trudi.figure.group.visible = false;
        return;
      }
      if (chaser) {
        updateChaser(dt);
        return;
      }
      if (isTrudiAway) {
        trudi.figure.group.visible = false;
        return;
      }
      if (metresOut > 0) walkBehindCounter(dt);
      else sellAtCounter(dt);
    }

    function walkBehindCounter(dt) {
      const before = placeOnWayOut();
      metresOut = Math.max(0, metresOut - WALK_TO_COUNTER_SPEED * dt);
      const place = placeOnWayOut();
      const facing = dt ? atan2(place.x - before.x, place.z - before.z) : trudi.figure.yaw;
      trudi.update(place, facing, 'waiting', WALK_TO_COUNTER_SPEED, dt);
    }

    function sellAtCounter(dt) {
      const place = placeOnWayOut();
      const distance = distanceBetween(nearest.counter, player());
      const look = 0.5 * sin(atan2(game.x - place.x, game.z - place.z) - nearest.turn);
      trudi.update(place, nearest.turn + (distance < ASKING_DISTANCE ? look : 0), 'selling', 0, dt);
      if (distance > FORGET_DISTANCE) hasAsked = false;
      if (distance > ASKING_DISTANCE || hasAsked || game.drive) return;
      say(lines.calling);
      hasAsked = true;
    }

    function updateStand(stand) {
      stand.group.visible = distanceBetween(stand, player()) < STAND_VISIBLE;
      stand.group.position.set(stand.x, game.ground(stand.x, stand.z), stand.z);
    }

    function updateEating(dt) {
      if (eatingLeft <= 0) return;
      eatingLeft = game.drive ? 0 : eatingLeft - dt;
      const arm = hero.limbs[0].arm;
      if (eatingLeft <= 0) {
        wurst.visible = false;
        arm.rotation.z = 0;
        return;
      }
      if (wurst.parent !== arm) arm.add(wurst);
      const bite = Math.max(0, sin(eatingLeft * 1.6) - 0.4) / 0.6;
      arm.rotation.x = -1.15 - 0.75 * bite;
      arm.rotation.z = -0.1 - 0.35 * bite;
    }

    function canOrder() {
      const busy =
        game.drive ||
        starting ||
        !document.getElementById('big').hidden ||
        archive.open ||
        info.open ||
        settings.open;
      const stillEating = eatingLeft > EATING_SECONDS - NEXT_ORDER_AFTER;
      return (
        !busy &&
        !stillEating &&
        !chaser &&
        !isTrudiAway &&
        metresOut === 0 &&
        !streetPeople.asking &&
        distanceBetween(nearest.counter, player()) < COUNTER_REACH
      );
    }

    function update(dt) {
      clock += dt;
      if (!chaser)
        nearest = stands.reduce((best, stand) =>
          distanceBetween(stand, player()) < distanceBetween(best, player()) ? stand : best,
        );
      for (const stand of stands) updateStand(stand);
      updateTrudi(dt);
      updateEating(dt);
      choice.open = canOrder();
    }

    return {
      update,
      order,
      stands,
      /** A bratwurst without mustard, brought by Wurst-Trudi. */
      giveBratwurst() {
        eatingLeft = EATING_SECONDS;
        mustardStripe.visible = false;
        wurst.visible = true;
        playSizzle(false);
      },
      /** She was called and is not at her stand. */
      setTrudiAway(isAway) {
        isTrudiAway = isAway;
      },
      get chaser() {
        return chaser;
      },
    };
  })();
}
