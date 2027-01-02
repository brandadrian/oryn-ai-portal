// SANGAL ONE · Wurst-Trudi: figure and movements, at the grill and while chasing
import * as T from 'three';
import { game } from '../../core/state.js';
import { streetPeople } from '../street-people.js';
import { cos, cube, hypot, mat, sin, tex } from '../../core/renderer.js';
import { faces } from '../people.js';
import { standBall, standRod } from './stand.js';

export let createTrudi;
export function setup() {
  createTrudi = (() => {
    const { parts, body, bend, turnTo } = streetPeople.kit;
    const COLOURS = {
      dress: 0x6b4f8a,
      apron: 0xf3efe6,
      skin: 0xe0ab8e,
      hair: 0xd9d6d1,
      shoe: 0x3b2c2a,
      stocking: 0x8d6f58,
      bag: 0x5b2f26,
      brass: 0xd8b04a,
      pearl: 0xf2e3b2,
    };
    const DRESS_FLOWERS = [0xf3d4e4, 0xf0c14a, 0xffffff];
    const RUN_SPEED = 3;
    const VISIBLE_DISTANCE = 90;
    const POSES = {
      // One hand turns the sausages, the other one tells the story
      selling: (swing) => [
        [-0.95 + 0.1 * sin(swing * 0.25), 0.1, -0.45 + 0.18 * sin(swing * 0.32), 0],
        [-1.15 + 0.3 * sin(swing * 0.11), 0.35 + 0.25 * sin(swing * 0.17), -0.9 + 0.3 * sin(swing * 0.14), 0],
        [0.16, 0.2 * sin(swing * 0.06)],
      ],
      waiting: (swing) => [
        [-0.25, 0.12, -1.1, 0],
        [-0.3, 0.08, -0.9, 0],
        [0, 0.2 * sin(swing * 0.06)],
      ],
      // The handbag goes round above the head
      angry: (swing, stride) => [
        [-2.3 + 0.55 * sin(swing), 0.25, -0.5 + 0.4 * sin(swing + 0.7), 0],
        [-0.9 + 0.5 * sin(stride), 0.2, -1.5, 0],
        [0.05 * sin(swing), 0],
      ],
      // Hands on the knees, out of breath
      exhausted: (swing) => [
        [-0.75, 0.1, -0.3, 0],
        [-0.75, 0.1, -0.3, 0],
        [0.35 + 0.08 * sin(swing * 0.67), 0],
      ],
    };
    const MOOD_OF_STATE = {
      selling: 'selling',
      notice: 'angry',
      chase: 'angry',
      exhausted: 'exhausted',
      walkHome: 'waiting',
    };

    function paintFace(g, fill) {
      const line = (width, colour, x0, y0, x1, y1, x2, y2) => {
        g.lineWidth = width;
        g.strokeStyle = colour;
        g.beginPath();
        g.moveTo(x0, y0);
        g.quadraticCurveTo(x1, y1, x2, y2);
        g.stroke();
      };
      const oval = (colour, x, y, width, height) => {
        g.fillStyle = colour;
        g.beginPath();
        g.ellipse(x, y, width, height, 0, 0, 7);
        g.fill();
      };
      fill(0, 0, 256, 256, '#e8b99b');
      for (const side of [-1, 1]) {
        const eyeX = 128 + side * 38;
        oval('#f0a58c66', 128 + side * 52, 152, 22, 22);
        oval('#ffffff', eyeX, 112, 15, 10);
        oval('#4d6a78', eyeX - side * 2, 112, 7.5, 7.5);
        oval('#111111', eyeX - side * 2, 112, 3.6, 3.6);
        line(7, '#c9c4bd', eyeX - side * 20, 97, eyeX, 84, eyeX + side * 22, 86);
        line(2, '#b98468', eyeX + side * 20, 116, eyeX + side * 30, 114, eyeX + side * 33, 106);
        line(2.5, '#b98468', 128 + side * 22, 146, 128 + side * 44, 160, 128 + side * 38, 186);
        g.strokeStyle = '#7a5a2e';
        g.lineWidth = 4;
        g.beginPath();
        g.arc(eyeX, 113, 21, 0, 7);
        g.stroke();
      }
      line(4, '#7a5a2e', 112, 110, 128, 104, 144, 110);
      for (const y of [52, 62]) line(2, '#c8967a', 90, y, 128, y - 6, 166, y);
      oval('#b5493f', 128, 188, 19, 9);
      oval('#6d2420', 128, 189, 13, 5);
    }

    function createFace() {
      const geometry = faces[0].clone();
      const { uv, position } = geometry.attributes;
      for (let i = 0; i < uv.count; i++)
        uv.setXY(i, 0.5 + position.getX(i) * 0.94, 0.5 + position.getY(i) * 0.98);
      return [geometry, mat(tex(256, 256, paintFace))];
    }

    function dressFlowers(torso) {
      for (let i = 0; i < 46; i++) {
        const turn = i * 2.4;
        const height = 0.44 + (i % 12) * 0.075;
        const onSkirt = height < 0.95;
        const width = onSkirt ? 0.255 - 0.05 * (height - 0.44) : 0.21;
        const depth = onSkirt ? 0.225 - 0.05 * (height - 0.44) : 0.175;
        torso.add(
          standBall,
          DRESS_FLOWERS[i % DRESS_FLOWERS.length],
          sin(turn) * width,
          height,
          cos(turn) * depth,
          0.03,
          0.03,
          0.03,
        );
      }
    }

    function createFigure() {
      const figure = body({
        coat: COLOURS.dress,
        pants: COLOURS.stocking,
        skin: COLOURS.skin,
        shoe: COLOURS.shoe,
        wide: 1.24,
        face: createFace(),
        torso(torso) {
          torso.add(new T.CylinderGeometry(0.42, 0.56, 1, 18), COLOURS.dress, 0, 0.68, 0, 0.46, 0.56, 0.4);
          torso.add(cube, COLOURS.apron, 0, 0.84, 0.19, 0.3, 0.42, 0.02, -0.06);
          torso.add(cube, COLOURS.apron, 0, 1.16, 0.172, 0.24, 0.26, 0.014);
          torso.add(standRod, 0xffffff, 0, 1.43, 0, 0.22, 0.035, 0.2);
          dressFlowers(torso);
        },
        head(head) {
          head.add(standBall, COLOURS.hair, 0, 0.215, -0.012, 0.236, 0.15, 0.25);
          head.add(standBall, COLOURS.hair, 0, 0.14, -0.055, 0.23, 0.21, 0.18);
          head.add(standBall, COLOURS.hair, 0, 0.3, -0.05, 0.115, 0.1, 0.115);
          for (const side of [-1, 1])
            head.add(standBall, COLOURS.pearl, side * 0.112, 0.07, 0.02, 0.018, 0.018, 0.018);
        },
        fore(forearm) {
          forearm.add(standRod, COLOURS.skin, 0, -0.15, 0, 0.088, 0.22, 0.1);
        },
      });
      parts()
        .add(cube, COLOURS.bag, 0, -0.5, 0.02, 0.07, 0.17, 0.24)
        .add(cube, COLOURS.brass, 0, -0.43, 0.145, 0.03, 0.03, 0.012)
        .bar(COLOURS.bag, [0, -0.42, -0.07], [0, -0.3, 0.01], 0.018)
        .bar(COLOURS.bag, [0, -0.42, 0.1], [0, -0.3, 0.02], 0.018)
        .mesh(figure.arms[0].elbow);
      return figure;
    }

    function moveLegs(figure, stride, speed) {
      const effort = Math.min(1, speed / 2);
      const running = speed > RUN_SPEED;
      for (const { hip, knee, s: side } of figure.legs) {
        hip.rotation.x = (running ? 0.75 : 0.42) * effort * side * sin(stride) - 0.08 * effort;
        knee.rotation.x = (running ? 1.1 : 0.5) * effort * Math.max(0, side * cos(stride));
      }
      return effort;
    }

    return () => {
      const figure = createFigure();
      figure.yaw = 0;
      let stride = 0;
      let swing = 0;
      return {
        figure,
        update(position, facing, state, speed, dt) {
          const mood = MOOD_OF_STATE[state] || 'waiting';
          swing += dt * 9;
          stride += speed * dt * (speed > RUN_SPEED ? 2.3 : 3);
          turnTo(figure, facing, dt, 12);
          const effort = moveLegs(figure, stride, speed);
          bend(figure, POSES[mood](swing, stride), dt, 10);
          figure.group.rotation.x = mood === 'exhausted' ? 0.28 : 0;
          figure.group.visible = hypot(position.x - game.x, position.z - game.z) < VISIBLE_DISTANCE;
          figure.group.position.set(
            position.x,
            game.ground(position.x, position.z) + 0.03 * effort * Math.abs(cos(stride)),
            position.z,
          );
        },
      };
    };
  })();
}
