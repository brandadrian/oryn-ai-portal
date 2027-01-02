// SANGAL ONE · Multergasse: paving, shop fronts, balconies, hanging name signs and things in front of the shops.
// All shops, colours and positions: data/content/2027/multergasse.json
import * as T from 'three';
import { game } from '../../core/state.js';
import { content, measured } from '../../core/loaded-data.js';
import { shopFronts } from '../shop-fronts.js';
import { PI, atan2, box, cos, grain, hypot, mat, quad, sin, tex } from '../../core/renderer.js';
import { wandRahmen } from './oldtown-details.js';
import { put } from '../facades.js';
import { leafGeo, slat } from '../../core/parts.js';
import { collisions } from '../trees.js';

export function setup() {
  {
    const street = content.multergasse;
    const { build, addBox, createSignSheet, wallPicture, texturedQuad, colorNumber } = shopFronts;
    const sheet = createSignSheet(2048, 1024);

    const MIN_WALL_LENGTH = 2;
    const METAL = 0x2a2c2e;
    const STEEL = 0x9fa4a6;
    const WOOD = 0x8a6a4a;
    const KIT_GROUND_FLOOR_SHARE = 0.36;
    const KIT_GROUND_FLOOR_MAX = 3.5;
    const KIT_FLOOR_HEIGHT = 3.15;
    const KIT_TOP_MARGIN = 0.35;
    const SMALL_PROP_RADIUS = 0.35;

    const ownerOf = (wall, house) => wall[10] || house[0];
    const wallLength = (wall) => hypot(wall[2] - wall[0], wall[3] - wall[1]);

    function distanceToStreet(pointX, pointZ) {
      let nearest = Infinity;
      street.axis.slice(1).forEach(([endX, endZ], index) => {
        const [startX, startZ] = street.axis[index];
        const dx = endX - startX;
        const dz = endZ - startZ;
        const along = Math.max(
          0,
          Math.min(1, ((pointX - startX) * dx + (pointZ - startZ) * dz) / (dx * dx + dz * dz)),
        );
        nearest = Math.min(nearest, hypot(startX + dx * along - pointX, startZ + dz * along - pointZ));
      });
      return nearest;
    }

    // Walls that stand on the ground and face the street, per house
    const wallsByHouse = new Map();
    for (const house of measured.houses) {
      for (const wall of house[6]) {
        const [x1, z1, x2, z2, base, eaves, , facesStreet, isRaised] = wall;
        if (!facesStreet || isRaised || wallLength(wall) < MIN_WALL_LENGTH) continue;
        const id = ownerOf(wall, house);
        const reach = street.reachOfHouse[id] || street.reachOfStreet;
        if (distanceToStreet((x1 + x2) / 2, (z1 + z2) / 2) > reach) continue;
        if (!wallsByHouse.has(id)) wallsByHouse.set(id, []);
        wallsByHouse.get(id).push(wandRahmen(x1, z1, x2, z2, base, eaves));
      }
    }
    for (const walls of wallsByHouse.values()) walls.sort((a, b) => b.l - a.l);
    const mainWall = (houseId) => wallsByHouse.get(houseId)?.[0];

    // ---- Paving: asphalt from wall to wall with two rows of light granite
    function strip(material, points, from, to, lift) {
      const edges = points.map(([x, z], index) => {
        const [beforeX, beforeZ] = points[Math.max(0, index - 1)];
        const [afterX, afterZ] = points[Math.min(points.length - 1, index + 1)];
        const length = hypot(afterX - beforeX, afterZ - beforeZ);
        const sideX = -(afterZ - beforeZ) / length;
        const sideZ = (afterX - beforeX) / length;
        return [
          [x + sideX * from, lift, z + sideZ * from],
          [x + sideX * to, lift, z + sideZ * to],
        ];
      });
      for (let index = 1; index < edges.length; index++) {
        const [a, b] = edges[index - 1];
        const [d, c] = edges[index];
        const length = hypot(d[0] - a[0], d[2] - a[2]);
        quad(material, a, d, c, b, length / 4, Math.abs(to - from) / 4);
      }
    }

    function groundMaterial(map, color, offset) {
      const material = mat(map, colorNumber(color));
      material.userData.ground = true;
      material.polygonOffset = true;
      material.polygonOffsetFactor = offset;
      material.polygonOffsetUnits = offset;
      return material;
    }

    function pave({ fromPoint, toPoint, halfWidth, color, gutterOffset, gutterWidth, gutterColor }) {
      const points = street.axis.slice(fromPoint, toPoint + 1);
      const asphaltPicture = tex(256, 256, (g, fillRect) => {
        fillRect(0, 0, 256, 256, '#f0f0f0');
        grain(g, 40);
      });
      const granitePicture = tex(256, 64, (g, fillRect) => {
        fillRect(0, 0, 256, 64, '#8c8880');
        for (let stoneX = 0; stoneX < 256; stoneX += 64) fillRect(stoneX + 2, 0, 60, 64, '#f6f4ee');
        grain(g, 18);
      });
      strip(groundMaterial(asphaltPicture, color, -6), points, -halfWidth, halfWidth, 0.02);
      const granite = groundMaterial(granitePicture, gutterColor, -7);
      for (const side of [-1, 1])
        strip(
          granite,
          points,
          side * gutterOffset - gutterWidth / 2,
          side * gutterOffset + gutterWidth / 2,
          0.03,
        );
    }

    // ---- Shop fronts
    function buildFront(front) {
      const walls = wallsByHouse.get(front.houseId);
      if (!walls) {
        console.warn('No street wall for house ' + front.houseId);
        return;
      }
      const side = front.sideShop ? { ...front, shops: [front.sideShop] } : front;
      walls.forEach((frame, index) => build(frame, index ? side : front, sheet, !index || !!front.sideShop));
    }

    // ---- Facades: the floors follow the same rule as facade() in facades.js
    function floorLevel(frame, floor) {
      const groundFloor = Math.min(KIT_GROUND_FLOOR_MAX, frame.H * KIT_GROUND_FLOOR_SHARE);
      const count = Math.max(1, Math.round((frame.H - groundFloor) / KIT_FLOOR_HEIGHT));
      const floorHeight = (frame.H - groundFloor - KIT_TOP_MARGIN) / count;
      return { bottom: groundFloor + 0.15 + floor * floorHeight, height: floorHeight, count };
    }

    // A curved stone slab on a bracket with a wrought iron railing
    function addBalcony({ houseId, along, floor, width }) {
      const frame = mainWall(houseId);
      const { bottom } = floorLevel(frame, floor);
      const slabY = bottom + 0.42;
      const segments = 7;
      const reach = 0.95;
      addBox(frame, along, slabY - 0.16, 0.5, width * 0.5, 0.22, 0.5, 0xa9a69c);
      const edge = Array.from({ length: segments + 1 }, (_, index) => {
        const turn = (index / segments - 0.5) * PI;
        return [along + (sin(turn) * width) / 2, 0.3 + cos(turn) * (reach - 0.3)];
      });
      for (let index = 0; index < segments; index++) {
        const [m1, d1] = edge[index];
        const [m2, d2] = edge[index + 1];
        const centre = (m1 + m2) / 2;
        const depth = (d1 + d2) / 2;
        const length = hypot(m2 - m1, d2 - d1);
        const [x, y, z] = frame.pt(centre, slabY, depth);
        const rotation = frame.rot - atan2(d2 - d1, m2 - m1);
        addBox(frame, centre, slabY, depth, Math.abs(m2 - m1) + 0.02, 0.12, depth, 0xb7b4aa);
        for (const railY of [0.2, 0.95])
          put('part', x, y + railY, z, rotation, length + 0.03, 0.04, 0.04, METAL);
        for (const post of [-0.33, 0, 0.33])
          put(
            'trim',
            x + post * length * cos(rotation),
            y + 0.55,
            z - post * length * sin(rotation),
            rotation,
            0.03,
            0.8,
            0.03,
            METAL,
          );
        put('trim', x, y + 0.58, z, rotation, length * 0.5, 0.3, 0.02, METAL);
      }
    }

    // Upright fields of visible brick between the windows
    function addBrick({ houseId, color, columns }) {
      const frame = mainWall(houseId);
      const { bottom, height, count } = floorLevel(frame, 1);
      for (let column = 0; column <= columns; column++) {
        const along = (column / columns - 0.5) * (frame.l - 0.9);
        for (let floor = 1; floor < count; floor++) {
          const y = bottom + (floor - 0.5) * height;
          addBox(frame, along, y, 0.045, 0.42, height * 0.8, 0.05, color);
        }
      }
    }

    function addLettering({ houseId, text, along, height, width, letterHeight, color, textColor, font }) {
      const frame = mainWall(houseId);
      const area = sheet.addText({ text, color, textColor, font, width, height: letterHeight });
      addBox(frame, along, height, 0.5, width + 0.16, letterHeight + 0.14, 0.3, textColor);
      wallPicture(frame, sheet.material, area, along, height, width, letterHeight, 0.515);
    }

    function addStreetPlate({ houseId, along, height }) {
      const frame = mainWall(houseId);
      const area = sheet.addText({
        text: 'Multergasse',
        color: '#1f4a94',
        textColor: '#ffffff',
        font: 'sans',
        width: 1.05,
        height: 0.3,
      });
      addBox(frame, along, height, 0.28, 1.09, 0.34, 0.03, 0xe9ecf2);
      wallPicture(frame, sheet.material, area, along, height, 1.05, 0.3, 0.295);
    }

    // ---- The name of the street in big letters on a bar between the houses
    function addNameSign({ x: centreX, z: centreZ, height, letterHeight }) {
      const nearest = street.axis
        .slice(1)
        .map((end, index) => [street.axis[index], end])
        .sort((a, b) => middleDistance(a) - middleDistance(b))[0];
      const [[startX, startZ], [endX, endZ]] = nearest;
      const direction = atan2(endX - startX, endZ - startZ);
      const width = letterHeight * 6.6;
      const level = game.ground(centreX, centreZ) + height;
      const acrossX = cos(direction);
      const acrossZ = -sin(direction);
      const area = sheet.addText({
        text: 'MULTERGASSE',
        color: null,
        textColor: '#4b4d4a',
        font: 'sans',
        width,
        height: letterHeight,
      });
      const corner = (side, y) => [
        centreX + (acrossX * side * width) / 2,
        level + y,
        centreZ + (acrossZ * side * width) / 2,
      ];
      const offset = 0.02;
      for (const side of [-1, 1]) {
        const shift = ([cornerX, y, cornerZ]) => [
          cornerX + sin(direction) * offset * side,
          y,
          cornerZ + cos(direction) * offset * side,
        ];
        const corners = [
          corner(-side, 0),
          corner(side, 0),
          corner(side, letterHeight),
          corner(-side, letterHeight),
        ];
        texturedQuad(letterMaterial, corners.map(shift), area);
      }
      put('part', centreX, level + letterHeight + 0.05, centreZ, direction, width + 0.5, 0.1, 0.1, STEEL);
      put('part', centreX, level + letterHeight + 0.1, centreZ, direction, 14, 0.025, 0.025, METAL);

      function middleDistance([[x1, z1], [x2, z2]]) {
        return hypot((x1 + x2) / 2 - centreX, (z1 + z2) / 2 - centreZ);
      }
    }
    // The letters are open to both sides, each side shows its own readable face
    const letterMaterial = sheet.material.clone();
    letterMaterial.side = T.FrontSide;
    letterMaterial.userData.placed = true;

    // ---- Things in front of the shops. part(along, height, out, width, height, depth, colour, shape) works in metres around the prop
    function propFrame(frame, along, out) {
      const [x, , z] = frame.pt(along, 0, 0.24 + out);
      const part = (right, y, forward, width, height, depth, color, geometry) => {
        box(
          x + right * cos(frame.rot) + forward * sin(frame.rot),
          y,
          z - right * sin(frame.rot) + forward * cos(frame.rot),
          width,
          height,
          depth,
          color,
          frame.rot,
          geometry,
        );
      };
      const pictureOn = (area, width, height, y, forward, turned) => {
        const level = game.ground(x, z);
        const flip = turned ? -1 : 1;
        const point = (right, pointY) => [
          x + right * flip * cos(frame.rot) + forward * flip * sin(frame.rot),
          level + pointY,
          z - right * flip * sin(frame.rot) + forward * flip * cos(frame.rot),
        ];
        const half = width / 2;
        texturedQuad(
          sheet.material,
          [
            point(-half, y - height / 2),
            point(half, y - height / 2),
            point(half, y + height / 2),
            point(-half, y + height / 2),
          ],
          area,
        );
      };
      return { x, z, part, pictureOn };
    }

    const CLOTH_COLORS = [0x2f3f57, 0xe3ddd0, 0x8a3f3f, 0x6f7f6a, 0xc9a56a, 0x9fb2c4, 0xd9a7b5];
    const SHOE_COLORS = [0x7fd13b, 0xe2602b, 0x2b6fb5, 0x2b2b2e, 0xd94f8a, 0xf0c33c];

    const PROPS = {
      board({ part, pictureOn }, prop) {
        const area = sheet.addText({ ...prop, font: 'sans', width: 0.62, height: 0.86 });
        part(0, 0.62, 0, 0.7, 1, 0.07, STEEL);
        for (const turned of [false, true]) pictureOn(area, 0.62, 0.86, 0.66, 0.045, turned);
        for (const side of [-1, 1]) part(0, 0.05, side * 0.2, 0.72, 0.06, 0.05, STEEL);
      },
      poster({ part, pictureOn }, prop) {
        const area = sheet.addText({ ...prop, font: 'sans', width: 0.7, height: 1.3 });
        part(0, 1, 0, 0.78, 1.4, 0.05, STEEL);
        for (const turned of [false, true]) pictureOn(area, 0.7, 1.3, 1, 0.035, turned);
        for (const side of [-1, 1]) part(side * 0.33, 0.14, 0, 0.05, 0.28, 0.5, STEEL);
      },
      shoeRack({ part }) {
        part(0, 0.09, 0, 0.75, 0.08, 0.6, WOOD);
        part(0, 0.9, 0, 0.12, 1.6, 0.5, 0xf2f2ef);
        for (let level = 0; level < 5; level++) {
          const y = 0.35 + level * 0.29;
          part(0, y, 0, 0.7, 0.02, 0.5, 0xe9e9e6);
          for (let shoe = 0; shoe < 4; shoe++) {
            const right = shoe % 2 ? 0.22 : -0.22;
            const forward = shoe < 2 ? 0.14 : -0.12;
            part(
              right,
              y + 0.06,
              forward,
              0.24,
              0.1,
              0.11,
              SHOE_COLORS[(level * 3 + shoe) % SHOE_COLORS.length],
            );
          }
        }
      },
      clothesRail({ part }) {
        for (const side of [-1, 1]) {
          part(side * 0.7, 0.75, 0, 0.04, 1.5, 0.04, STEEL);
          part(side * 0.7, 0.05, 0, 0.05, 0.05, 0.5, STEEL);
        }
        part(0, 1.5, 0, 1.44, 0.04, 0.04, STEEL);
        for (let item = 0; item < 12; item++)
          part(
            -0.6 + item * 0.11,
            1.05 + 0.03 * (item % 3),
            0,
            0.07,
            0.8,
            0.42,
            CLOTH_COLORS[(item * 3) % CLOTH_COLORS.length],
          );
      },
      bin({ part }) {
        part(0, 0.5, 0, 0.42, 1, 0.42, 0xb3b7b8, slat);
        part(0, 1.02, 0, 0.44, 0.05, 0.44, 0x55595a, slat);
      },
      bench({ part }) {
        for (const side of [-1, 1]) part(side * 0.75, 0.22, 0, 0.08, 0.44, 0.42, METAL);
        for (const forward of [-0.15, 0, 0.15]) part(0, 0.46, forward, 1.8, 0.05, 0.13, WOOD);
      },
      table({ part }) {
        part(0, 0.37, 0, 0.06, 0.74, 0.06, METAL);
        part(0, 0.02, 0, 0.44, 0.04, 0.44, METAL, slat);
        part(0, 0.75, 0, 0.66, 0.04, 0.66, 0xe9e1cb, slat);
        for (const side of [-1, 1]) {
          part(side * 0.68, 0.45, 0, 0.4, 0.05, 0.4, WOOD);
          part(side * 0.87, 0.72, 0, 0.04, 0.5, 0.38, WOOD);
          for (const forward of [-0.16, 0.16]) part(side * 0.68, 0.22, forward, 0.34, 0.44, 0.03, METAL);
        }
      },
      planter({ part }) {
        part(0, 0.4, 0, 0.9, 0.8, 0.9, 0x8d7c6c, slat);
        part(0, 1.35, 0, 1.05, 1.3, 1.05, 0x35562c, leafGeo);
        part(0, 2.05, 0, 0.7, 0.9, 0.7, 0x41683a, leafGeo);
      },
    };

    function addProp(prop) {
      const frame = mainWall(prop.houseId);
      const place = propFrame(frame, prop.along, prop.out);
      PROPS[prop.type](place, prop);
      collisions.push([place.x, place.z, SMALL_PROP_RADIUS]);
    }

    pave(street.asphalt);
    street.fronts.forEach(buildFront);
    street.brickPanels.forEach(addBrick);
    street.balconies.forEach(addBalcony);
    street.lettering.forEach(addLettering);
    street.streetPlates.forEach(addStreetPlate);
    street.nameSigns.forEach(addNameSign);
    street.props.forEach(addProp);
  }
}
