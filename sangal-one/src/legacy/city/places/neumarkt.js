// SANGAL ONE · Neumarkt: shopping centre Neumarkt 1 to 5, Vadianplatz with the fountain and the bus stop Bleicheli.
// Shops, signs, colours and positions: data/content/2027/neumarkt.json. The walls come from the survey in the tile.
import * as T from 'three';
import { game } from '../../core/state.js';
import { content } from '../../core/loaded-data.js';
import { shopFronts } from '../shop-fronts.js';
import { QUARTER_HOUSES, landmark, paintHooks, tileHooks } from '../district-build.js';
import { PI, atan2, cos, hypot, mat, sin, tex, tri } from '../../core/renderer.js';
import { Werk, wandRahmen } from '../old-town/oldtown-details.js';
import { tileHeight } from '../districts.js';

export function setup() {
  {
    const place = content.neumarkt;
    const { build, addBox, createSignSheet, wallPicture, texturedQuad, colorNumber, fillBox } = shopFronts;
    const TILE = '-1,3';
    const sheet = createSignSheet(2048, 2048);
    const { facade } = place;

    // One picture of the podium shows 4 panels side by side and 6 m of height below the roof edge
    const PODIUM_TILE_WIDTH = 6.4;
    const PODIUM_TILE_HEIGHT = 6;
    // One picture of the towers shows 8 windows and 2 floors
    const TOWER_TILE_WIDTH = 12.8;
    const TOWER_FLOOR_HEIGHT = 3.35;
    const FOUNDATION_DEPTH = 1;
    const LOW_WALL_HEIGHT = 5;
    const MIN_SHOP_LENGTH = 2.2;
    const MIN_CLADDING_ABOVE_SHOP = 2.5;
    const SHOP_REACH = 7;
    const RIM_HEIGHT = 0.22;
    const YELLOW = '#e9c01f';
    const STEEL = '#8f9698';
    const DARK_STEEL = '#25282b';
    const CONCRETE = '#a29d94';

    for (const houseId of place.hiddenHouses) QUARTER_HOUSES[houseId] = { hide: true };

    // ---- Pictures of the facades
    function paintWindow(g, x, y, width, height, seed) {
      const light = g.createLinearGradient(0, y, 0, y + height);
      light.addColorStop(0, '#9db8c8');
      light.addColorStop(0.55, facade.windowColor);
      light.addColorStop(1, '#31454f');
      g.fillStyle = light;
      g.fillRect(x, y, width, height);
      if (seed % 5 === 1) fillBox(g, x, y, width, height * 0.4, '#8fa09fcc');
      if (seed % 7 === 2)
        for (let fold = 0; fold < 5; fold++)
          fillBox(g, x + (fold * width) / 5, y, width / 9, height, '#dfe6e866');
    }

    const towerPicture = tex(1024, 512, (g) => {
      const axis = 128;
      const floor = 256;
      fillBox(g, 0, 0, 1024, 512, facade.panelColor);
      for (let index = 0; index < 16; index++) {
        const x = (index % 8) * axis;
        const y = Math.floor(index / 8) * floor;
        fillBox(g, x + 12, y + 62, axis - 24, 158, '#1f3138');
        paintWindow(g, x + 18, y + 68, axis - 36, 146, index * 3 + 1);
        fillBox(g, x - 3, y, 6, floor, facade.lineColor);
      }
      for (const y of [20, 52, 276, 308]) fillBox(g, 0, y, 1024, 4, facade.lineColor);
    });

    const podiumPicture = tex(1024, 960, (g) => {
      const metre = 160;
      const windowTop = 2.2 * metre;
      const windowHeight = 1.75 * metre;
      fillBox(g, 0, 0, 1024, 960, facade.panelColor);
      for (let index = 0; index < 4; index++) {
        paintWindow(g, index * 256 + 6, windowTop, 244, windowHeight, index * 4 + 1);
        fillBox(g, index * 256 - 5, windowTop, 10, windowHeight, '#1f2c32');
      }
      for (const row of [0.05, 0.75, 1.45, 2.17, 3.97, 4.65, 5.35])
        fillBox(g, 0, row * metre, 1024, 7, facade.lineColor);
      // The upright joints are wider apart than the windows
      for (const x of [0, 512]) {
        fillBox(g, x, 0, 6, windowTop, facade.lineColor);
        fillBox(g, x, windowTop + windowHeight, 6, 400, facade.lineColor);
      }
    });

    function glassPanels(picture) {
      const material = mat(picture);
      material.roughness = 0.38;
      return material;
    }
    const towerMaterial = glassPanels(towerPicture);
    const podiumMaterial = glassPanels(podiumPicture);
    const roofMaterial = mat(null, colorNumber(facade.roofColor));
    const roofBoxMaterial = mat(null, colorNumber(facade.roofBoxColor));

    // ---- Walls of the survey
    function readWalls(tile, { houseId, podiumTop }) {
      return tile.houses
        .filter((house) => house.id == houseId)
        .flatMap((house) => house.p)
        .map((wall) => {
          const [x1, z1, x2, z2, base, eaves] = wall
            .slice(0, 6)
            .map((value, index) => value / 100 + (index > 3 ? 0 : index % 2 ? tile.cz : tile.cx));
          return {
            x1,
            z1,
            x2,
            z2,
            base,
            eaves,
            podiumTop,
            length: hypot(x2 - x1, z2 - z1),
            isOnGround: !(wall[7] & 2),
          };
        });
    }

    function wallQuad(material, { x1, z1, x2, z2 }, bottom, top, area) {
      texturedQuad(
        material,
        [
          [x1, bottom, z1],
          [x2, bottom, z2],
          [x2, top, z2],
          [x1, top, z1],
        ],
        area,
      );
    }

    function drawTowerWall(wall, bottom) {
      const columns = Math.max(1, Math.round((wall.length / TOWER_TILE_WIDTH) * 8));
      const floors = Math.max(1, Math.round((wall.eaves - bottom) / TOWER_FLOOR_HEIGHT));
      wallQuad(towerMaterial, wall, bottom, wall.eaves, {
        left: 0,
        right: columns / 8,
        bottom: -floors / 2,
        top: 0,
      });
    }

    function drawPodiumWall(wall) {
      const { base, podiumTop, length } = wall;
      const bottom = base - FOUNDATION_DEPTH;
      const columns = Math.max(1, Math.round((length / PODIUM_TILE_WIDTH) * 2)) / 2;
      wallQuad(podiumMaterial, wall, bottom, podiumTop, {
        left: 0,
        right: columns,
        bottom: 1 - (podiumTop - bottom) / PODIUM_TILE_HEIGHT,
        top: 1,
      });
    }

    function drawWall(wall) {
      const frame = wandRahmen(wall.x1, wall.z1, wall.x2, wall.z2, wall.base, wall.eaves);
      if (wall.eaves - wall.base < LOW_WALL_HEIGHT && !wall.isOnGround) {
        wallQuad(roofBoxMaterial, wall, wall.base, wall.eaves, { left: 0, right: 1, bottom: 0, top: 1 });
        return;
      }
      if (wall.isOnGround) drawPodiumWall(wall);
      const isTower = wall.eaves > wall.podiumTop + LOW_WALL_HEIGHT;
      if (isTower) drawTowerWall(wall, wall.isOnGround ? wall.podiumTop : wall.base);
      addBox(frame, 0, wall.eaves - wall.base, 0.12, wall.length + 0.2, RIM_HEIGHT, 0.3, facade.lineColor);
    }

    // The level triangles of the survey
    function drawRoofs(tile, { houseId }) {
      let first = 0;
      for (const house of tile.houses) {
        if (house.id == houseId) {
          for (let index = first; index < first + house.r; index++) {
            const corners = [0, 3, 6].map((offset) => {
              const at = index * 9 + offset;
              return [
                tile.cx + tile.shapes[at] / 50,
                tile.shapes[at + 1] / 50,
                tile.cz + tile.shapes[at + 2] / 50,
              ];
            });
            tri(roofMaterial, ...corners);
          }
        }
        first += house.r;
      }
    }

    // ---- Ground floor: each wall is cut into pieces that follow the slope of the street
    function splitWall(wall) {
      const count = Math.max(1, Math.round(wall.length / facade.segmentLength));
      const at = (index) => [
        wall.x1 + ((wall.x2 - wall.x1) * index) / count,
        wall.z1 + ((wall.z2 - wall.z1) * index) / count,
      ];
      const outX = -(wall.z2 - wall.z1) / wall.length;
      const outZ = (wall.x2 - wall.x1) / wall.length;
      return Array.from({ length: count }, (_, index) => {
        const [x1, z1] = at(index);
        const [x2, z2] = at(index + 1);
        const levels = [
          [x1, z1],
          [x2, z2],
        ].map(([x, z]) => tileHeight(wall.tile, x + outX, z + outZ));
        const base = (levels[0] + levels[1]) / 2;
        return {
          x: (x1 + x2) / 2,
          z: (z1 + z2) / 2,
          podiumTop: wall.podiumTop,
          frame: wandRahmen(x1, z1, x2, z2, base, wall.podiumTop),
        };
      });
    }

    function nearest(items, { x, z }) {
      const distance = (item) => hypot(item.x - x, item.z - z);
      return items.reduce((best, item) => (!best || distance(item) < distance(best) ? item : best), null);
    }

    const PLAIN_GLASS = {
      sign: '',
      signColor: facade.groundFloorColor,
      textColor: '#ffffff',
      goods: 'clothes',
    };

    function drawGroundFloors(walls) {
      const segments = walls
        .filter((wall) => wall.isOnGround && wall.length > MIN_SHOP_LENGTH)
        .flatMap(splitWall);
      const shopOf = new Map(place.shops.map((shop) => [nearest(segments, shop), shop]));
      for (const segment of segments) {
        const neighbour = nearest(place.shops, segment);
        const isNear = hypot(neighbour.x - segment.x, neighbour.z - segment.z) < SHOP_REACH * 2;
        const shop = shopOf.get(segment) || {
          ...PLAIN_GLASS,
          goods: isNear ? neighbour.goods : PLAIN_GLASS.goods,
        };
        const height = Math.min(
          facade.shopHeight,
          segment.podiumTop - segment.frame.b - MIN_CLADDING_ABOVE_SHOP,
        );
        const bays = Math.max(1, Math.round(segment.frame.l / facade.bayWidth));
        build(
          segment.frame,
          {
            height,
            style: 'glass',
            wallColor: facade.groundFloorColor,
            frameColor: facade.frameColor,
            plinthColor: facade.frameColor,
            plinthHeight: 0.2,
            bayWidth: facade.bayWidth,
            doorBay: shopOf.has(segment) ? Math.floor(bays / 2) : -1,
            shops: [shop],
          },
          sheet,
        );
        addBox(
          segment.frame,
          0,
          height + 0.1,
          facade.canopyReach,
          segment.frame.l,
          0.16,
          facade.canopyReach,
          facade.lineColor,
        );
      }
    }

    // ---- Letters and advertising boards on the cladding. height: metres above sea level of the survey
    function findWall(walls, { x, z }) {
      const candidates = walls
        .filter((wall) => wall.isOnGround && wall.length > MIN_SHOP_LENGTH)
        .map((wall) => {
          const ux = (wall.x2 - wall.x1) / wall.length;
          const uz = (wall.z2 - wall.z1) / wall.length;
          const along = Math.max(0, Math.min(wall.length, (x - wall.x1) * ux + (z - wall.z1) * uz));
          return {
            wall,
            along: along - wall.length / 2,
            distance: hypot(wall.x1 + ux * along - x, wall.z1 + uz * along - z),
          };
        });
      const { wall, along } = candidates.sort((a, b) => a.distance - b.distance)[0];
      return {
        along,
        frame: wandRahmen(wall.x1, wall.z1, wall.x2, wall.z2, 0, wall.eaves),
        halfLength: wall.length / 2,
      };
    }

    // Keeps a sign of this width inside its wall
    const clampAlong = ({ along, halfLength }, width) => {
      const limit = Math.max(0, halfLength - width / 2);
      return Math.max(-limit, Math.min(limit, along));
    };

    function addLetters(walls, letters) {
      const spot = findWall(walls, letters);
      const along = clampAlong(spot, letters.width);
      const face = sheet.addText({
        text: letters.text,
        color: null,
        textColor: letters.color,
        font: letters.font,
        width: letters.width,
        height: letters.letterHeight,
      });
      wallPicture(
        spot.frame,
        sheet.material,
        face,
        along,
        letters.height,
        letters.width,
        letters.letterHeight,
        0.24,
      );
    }

    function paintBoard(g, width, height, cells) {
      for (const cell of cells) {
        const x = cell.x * width;
        const y = cell.y * height;
        const cellWidth = cell.width * width;
        const cellHeight = cell.height * height;
        fillBox(g, x, y, cellWidth, cellHeight, cell.color);
        const lines = cell.text.split('\n');
        const lineHeight = cellHeight / lines.length;
        g.fillStyle = cell.textColor;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font =
          (cell.font === 'serif' ? 'bold ' : cell.font === 'script' ? 'italic bold ' : 'bold ') +
          Math.round(lineHeight * cell.size) +
          'px ' +
          (cell.font === 'sans' ? 'Arial' : 'Georgia');
        lines.forEach((line, index) =>
          g.fillText(line, x + cellWidth / 2, y + (index + 0.53) * lineHeight, cellWidth * 0.9),
        );
      }
    }

    function addAdvertisingBoard(walls, board, index) {
      const spot = findWall(walls, board);
      const along = clampAlong(spot, board.width);
      const area = sheet.add('board' + index, board.width, board.boardHeight, (g, width, height) =>
        paintBoard(g, width, height, board.cells),
      );
      addBox(spot.frame, along, board.height, 0.4, board.width + 0.16, board.boardHeight + 0.16, 0.38, STEEL);
      wallPicture(
        spot.frame,
        sheet.material,
        area,
        along,
        board.height,
        board.width,
        board.boardHeight,
        0.415,
      );
    }

    // ---- Things on the square. All solid parts go into one mesh
    const torus = new T.TorusGeometry(0.33, 0.022, 5, 16);
    const plate = (outline, thickness = 0.06) => {
      const shape = new T.Shape();
      outline.forEach(([x, y], index) => (index ? shape.lineTo(x, y) : shape.moveTo(x, y)));
      return new T.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
    };
    const SHEET_TALL = plate([
      [-0.5, 0],
      [0.5, 0],
      [0.35, 1.5],
      [0.7, 2.7],
      [1.9, 3.4],
      [1.2, 4.1],
      [0.65, 5],
      [0.55, 7.4],
      [0.2, 6.2],
      [-0.1, 7.1],
      [-0.25, 5],
      [-0.35, 3],
    ]);
    const SHEET_WING = plate([
      [-0.45, 0],
      [0.25, 0],
      [0.2, 1.6],
      [0.9, 2.4],
      [1.3, 3.1],
      [0.9, 4.9],
      [-0.1, 4.2],
      [-0.35, 3],
      [-1.5, 2.1],
      [-1.4, 1.7],
      [-0.3, 1.8],
    ]);
    const SHEET_LOW = plate([
      [-1, 0],
      [0.9, 0],
      [0.7, 1],
      [1.1, 1.9],
      [0.2, 1.6],
      [-0.3, 2.3],
      [-0.7, 1.4],
    ]);
    const FOUNTAIN_BASE = [
      [-4.6, -1.8],
      [-1, -3.6],
      [3.4, -2.6],
      [4.8, 0.6],
      [2.2, 3.4],
      [-2.6, 3],
      [-4.9, 1],
    ];

    // Words on a flat board that stands on the ground, readable from both sides
    function standingText({ x, z, turn }, area, height, width, boardHeight, offset) {
      const level = game.ground(x, z);
      for (const side of [-1, 1]) {
        const point = (right, y) => [
          x + side * (right * cos(turn) + offset * sin(turn)),
          level + y,
          z + side * (-right * sin(turn) + offset * cos(turn)),
        ];
        const corners = [
          point(-width / 2, height - boardHeight / 2),
          point(width / 2, height - boardHeight / 2),
          point(width / 2, height + boardHeight / 2),
          point(-width / 2, height + boardHeight / 2),
        ];
        texturedQuad(sheet.material, corners, area);
      }
    }

    // Each entry draws around the origin of the prop and returns the radius that blocks the way
    const PROPS = {
      bowlPlanter(work) {
        work.dreh(
          [
            [0.35, 0],
            [0.7, 0.14],
            [1.15, 0.42],
            [1.2, 0.5],
            [1.1, 0.5],
            [0.95, 0.42],
          ],
          18,
          CONCRETE,
        );
        work.put('kugel', '#5f7f3c', 0, 0.42, 0, 2, 0.3, 2);
        return 1.15;
      },
      slatBench(work) {
        for (const side of [-1, 1]) {
          work.put('wuerfel', DARK_STEEL, side * 0.85, 0.2, 0, 0.06, 0.42, 0.06, 0, 0, side * 0.35);
          work.put('wuerfel', DARK_STEEL, side * 0.75, 0.38, 0, 0.06, 0.05, 0.55);
        }
        for (let slatIndex = 0; slatIndex < 5; slatIndex++)
          work.put('wuerfel', '#2f3235', 0, 0.43, -0.24 + slatIndex * 0.12, 2.2, 0.05, 0.085);
        return 0.5;
      },
      cafeTable(work, { umbrella }) {
        work.dreh(
          [
            [0.25, 0],
            [0.25, 0.04],
            [0.03, 0.06],
            [0.03, 0.72],
            [0.36, 0.72],
            [0.36, 0.76],
            [0, 0.76],
          ],
          12,
          '#c9c6bd',
        );
        for (const side of [-1, 1]) {
          work.put('wuerfel', '#3b3e40', side * 0.7, 0.45, 0, 0.42, 0.04, 0.42);
          work.put('wuerfel', '#3b3e40', side * 0.9, 0.68, 0, 0.04, 0.42, 0.42);
          for (const depth of [-0.17, 0.17])
            work.put('wuerfel', STEEL, side * 0.7, 0.22, depth, 0.36, 0.44, 0.03);
        }
        if (umbrella) {
          work.glied([0, 0, 0], [0, 2.5, 0], 0.03, STEEL);
          work.dreh(
            [
              [1.5, 2.15],
              [1.48, 2.2],
              [0.05, 2.7],
            ],
            8,
            '#c93a2b',
          );
        }
        return 0.45;
      },
      lightMast(work) {
        work.glied([0, 0, 0], [0, 15, 0], 0.17, DARK_STEEL, 0.1);
        for (const height of [12.5, 13.6, 14.7]) {
          for (const side of [-1, 1])
            work.put('wuerfel', DARK_STEEL, side * 0.45, height, 0, 0.45, 0.28, 0.35, 0, 0, side * 0.3);
          work.put('wuerfel', DARK_STEEL, 0, height, 0, 0.9, 0.07, 0.07);
        }
        return 0.25;
      },
      posterColumn(work, prop) {
        work.dreh(
          [
            [0.66, 0],
            [0.66, 0.5],
            [0.58, 0.55],
            [0.58, 2.9],
            [0.7, 2.95],
            [0.7, 3.15],
            [0, 3.4],
          ],
          20,
          '#8d8f8c',
        );
        const colors = ['#d9d3c4', '#b8433a', '#2f5f86', '#e0b84a', '#4b4e52', '#7fa39a'];
        for (let poster = 0; poster < 12; poster++) {
          const angle = ((poster % 6) * PI) / 3;
          work.put(
            'wuerfel',
            colors[(poster * 5 + (poster > 5 ? 1 : 0)) % 6],
            sin(angle) * 0.56,
            poster > 5 ? 2.3 : 1.2,
            cos(angle) * 0.56,
            0.58,
            1,
            0.06,
            angle,
          );
        }
        const area = sheet.addText({
          text: 'KULTUR',
          color: '#2b2d30',
          textColor: '#ffffff',
          font: 'sans',
          width: 0.9,
          height: 0.2,
        });
        standingText(prop, area, 3.05, 0.9, 0.2, 0.71);
        return 0.7;
      },
      letterBox(work, prop) {
        work.put('wuerfel', DARK_STEEL, 0, 0.35, 0, 0.1, 0.7, 0.1);
        work.put('wuerfel', '#f5c400', 0, 1.1, 0, 0.5, 0.85, 0.36);
        work.put('wuerfel', '#3a3a3a', 0, 1.38, 0.185, 0.34, 0.05, 0.01);
        const area = sheet.addText({
          text: 'DIE POST',
          color: '#f5c400',
          textColor: '#1d1d1b',
          font: 'sans',
          width: 0.4,
          height: 0.12,
        });
        standingText(prop, area, 1.15, 0.4, 0.12, 0.19);
        return 0.3;
      },
      bin(work) {
        work.dreh(
          [
            [0.22, 0],
            [0.24, 0.9],
            [0.2, 0.98],
            [0, 0.98],
          ],
          14,
          '#b4b8b9',
        );
        return 0.25;
      },
      bicycle(work, { color }) {
        for (const wheel of [-0.52, 0.52]) work.put(torus, '#1d1e20', wheel, 0.35, 0);
        const [rear, front, pedals, seat, head] = [
          [-0.52, 0.35, 0],
          [0.52, 0.35, 0],
          [-0.05, 0.3, 0],
          [-0.2, 0.82, 0],
          [0.38, 0.85, 0],
        ];
        for (const [from, to] of [
          [rear, pedals],
          [pedals, seat],
          [seat, rear],
          [seat, head],
          [pedals, head],
          [head, front],
        ])
          work.glied(from, to, 0.016, color);
        work.put('wuerfel', '#1d1e20', -0.24, 0.92, 0, 0.26, 0.06, 0.14);
        work.put('wuerfel', '#1d1e20', 0.36, 1, 0, 0.05, 0.04, 0.5);
        return 0.4;
      },
      // Dark glass box over the stairs to the car park; its outline in the survey already blocks the way
      parkingPavilion(work, prop) {
        const { width, depth } = prop;
        const postStep = 1.4;
        work.put('wuerfel', '#1f3d3f', 0, 1, 0, width, 3, depth);
        work.put('wuerfel', '#4b5356', 0, 2.62, 0, width + 0.9, 0.24, depth + 0.9);
        for (const side of [-1, 1]) {
          for (let x = -width / 2; x <= width / 2; x += postStep)
            work.put('wuerfel', '#2c3437', x, 1, (side * depth) / 2, 0.08, 3, 0.1);
          for (let z = -depth / 2; z <= depth / 2; z += postStep)
            work.put('wuerfel', '#2c3437', (side * width) / 2, 1, z, 0.1, 3, 0.08);
        }
        const area = sheet.addText({
          text: 'P  Parkgarage Neumarkt',
          color: '#1d5aa8',
          textColor: '#ffffff',
          font: 'sans',
          width: 3.4,
          height: 0.4,
        });
        standingText(prop, area, 2.1, 3.4, 0.4, depth / 2 + 0.07);
        return 0;
      },
      // Sculpture of riveted sheet metal on a concrete base
      fountain(work) {
        const base = plate(FOUNTAIN_BASE, 1.1).rotateX(PI / 2);
        work.put(base, CONCRETE, 0, 0.55, 0);
        work.dreh(
          [
            [1.05, 0.3],
            [1.05, 1.25],
            [1.15, 1.28],
            [1.15, 1.38],
            [0.98, 1.38],
            [0.98, 1.2],
            [0, 1.2],
          ],
          24,
          '#7b2330',
          1.6,
          0,
          1,
        );
        work.dreh(
          [
            [0.97, 1.3],
            [0, 1.3],
          ],
          24,
          '#c9b25a',
          1.6,
          0,
          1,
        );
        work.put(SHEET_TALL, '#d5d7d6', 1, 0.55, -1.3, 1, 1, 1, 0.2);
        work.put(SHEET_TALL, '#8f2f33', 0.75, 0.55, -1.25, 0.22, 0.97, 1, 1.4);
        work.put(SHEET_LOW, '#2e3338', 1.2, 0.55, -1.2, 1, 1.5, 1, 0.75);
        work.put(SHEET_WING, '#c9cccc', -2.5, 0.55, 0.3, 1, 1, 1, 0.35);
        work.put(SHEET_WING, '#2e3338', -2.5, 0.55, 0.2, 0.7, 0.6, 1, 1.7);
        work.put(SHEET_LOW, '#6f7779', -0.7, 0.55, -1.4, 1, 1, 1, -0.4);
        work.put(SHEET_LOW, '#b8332e', -0.9, 0.55, -1.9, 0.7, 0.8, 1, 0.9);
        work.glied([0.3, 0.55, -0.9], [0.3, 4.4, -0.9], 0.06, YELLOW);
        work.put('wuerfel', '#b8332e', 1, 3.5, -1.3, 2, 0.08, 0.5, 0.2);
        work.put('wuerfel', YELLOW, -2.5, 3.1, 0.35, 0.8, 0.07, 0.35, 0.35);
        work.dreh(
          [
            [0.4, 0.5],
            [0.4, 1],
            [0, 1],
          ],
          14,
          '#c8502c',
          -3.4,
          0,
          -0.9,
        );
        return 4.4;
      },
      stele(work, prop) {
        work.put('wuerfel', '#22282b', 0, 1.25, 0, 1.1, 2.5, 0.28);
        const area = sheet.addText({
          text: prop.text,
          color: '#22282b',
          textColor: '#eef0ef',
          font: 'sans',
          width: 1,
          height: 0.9,
        });
        standingText(prop, area, 1.9, 1, 0.9, 0.145);
        return 0.5;
      },
      stopPost(work, prop) {
        work.put('wuerfel', '#7d8285', 0, 1.6, 0, 0.2, 3.2, 0.14);
        work.put('wuerfel', '#15181a', 0.75, 2.75, 0, 1.3, 0.75, 0.16);
        work.put('wuerfel', '#b51f2a', 0.75, 2.32, 0, 1.3, 0.2, 0.16);
        const departures = sheet.addText({
          text: '5 Rotmonten  2\n1 Winkeln  4\n2 Guggeien  6',
          color: '#15181a',
          textColor: '#f2b53c',
          font: 'sans',
          width: 1.2,
          height: 0.66,
        });
        const name = sheet.addText({
          text: prop.text,
          color: '#b51f2a',
          textColor: '#ffffff',
          font: 'sans',
          width: 1.2,
          height: 0.18,
        });
        const shifted = { ...prop, x: prop.x + 0.75 * cos(prop.turn), z: prop.z - 0.75 * sin(prop.turn) };
        standingText(
          shifted,
          departures,
          2.75 + game.ground(prop.x, prop.z) - game.ground(shifted.x, shifted.z),
          1.2,
          0.66,
          0.085,
        );
        standingText(
          shifted,
          name,
          2.32 + game.ground(prop.x, prop.z) - game.ground(shifted.x, shifted.z),
          1.2,
          0.18,
          0.085,
        );
        return 0.2;
      },
    };

    function addProps(tile, group) {
      const work = new Werk();
      for (const prop of place.props) {
        work.at(prop.x, game.ground(prop.x, prop.z), prop.z, prop.turn);
        const radius = PROPS[prop.type](work, prop);
        if (radius) tile.trunks.push([prop.x, prop.z, radius]);
      }
      work.fertig(group);
    }

    landmark(TILE, (tile, group) => {
      for (const building of place.buildings) {
        const walls = readWalls(tile, building).map((wall) => ({ ...wall, tile }));
        walls.forEach(drawWall);
        drawRoofs(tile, building);
      }
      const allWalls = place.buildings
        .flatMap((building) => readWalls(tile, building))
        .map((wall) => ({ ...wall, tile }));
      drawGroundFloors(allWalls);
      place.letters.forEach((letters) => addLetters(allWalls, letters));
      place.advertisingBoards.forEach((board, index) => addAdvertisingBoard(allWalls, board, index));
      addProps(tile, group);
    });

    // The small trees in the bowls are lower than the survey guesses
    tileHooks.push((tile, phase) => {
      if (phase || tile.key !== TILE) return;
      const { height, width, positions } = place.loweredTrees;
      for (const tree of tile.trees) {
        const x = tile.cx + tree[0] / 100;
        const z = tile.cz + tree[1] / 100;
        if (!positions.some(([treeX, treeZ]) => hypot(treeX - x, treeZ - z) < 0.6)) continue;
        tree[2] = height * 100;
        tree[3] = Math.min(tree[3], width * 100);
      }
    });

    // ---- Painted ground, in metres from the middle of the tile
    function fillGround(tile, g, { outline, color }) {
      g.beginPath();
      for (const [x, z] of outline) g.lineTo(x - tile.cx, z - tile.cz);
      g.closePath();
      g.fillStyle = color;
      g.fill();
    }

    function paintSquare(tile, g) {
      const { outline, jointColor, slabSize, slabAngle } = place.paving;
      g.save();
      fillGround(tile, g, place.paving);
      g.clip();
      g.translate(outline[0][0] - tile.cx, outline[0][1] - tile.cz);
      g.rotate(-slabAngle);
      g.fillStyle = jointColor;
      const reach = 90;
      for (let line = -reach; line < reach; line += slabSize) {
        g.fillRect(line, -reach, 0.07, 2 * reach);
        g.fillRect(-reach, line, 2 * reach, 0.07);
      }
      g.restore();
    }

    // Yellow zigzag line of a bus stop
    function paintBusStop(tile, g, { from, to, width }) {
      const length = hypot(to[0] - from[0], to[1] - from[1]);
      const teeth = Math.round(length / 3);
      g.save();
      g.translate(from[0] - tile.cx, from[1] - tile.cz);
      g.rotate(atan2(to[1] - from[1], to[0] - from[0]));
      g.strokeStyle = YELLOW;
      g.lineWidth = 0.16;
      g.setLineDash([]);
      g.strokeRect(0, -width / 2, length, width);
      g.beginPath();
      for (let tooth = 0; tooth <= teeth; tooth++)
        g.lineTo((tooth * length) / teeth, tooth % 2 ? width / 2 : -width / 2);
      g.stroke();
      g.restore();
    }

    paintHooks.push((tile, g, phase) => {
      if (tile.key !== TILE) return;
      if (!phase) {
        // Below the streets: no lawn between the buildings
        fillGround(tile, g, place.paving.surroundings);
        return;
      }
      paintSquare(tile, g);
      for (const stop of place.busStopMarks) paintBusStop(tile, g, stop);
    });
  }
}
