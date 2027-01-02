// SANGAL ONE · Rental scooters: model, parking places in the whole city, renting and riding while standing.
// A scooter is a vehicle type like the others, so steering, obstacles, bridges and pedestrians come from vehicles.js.
// All sizes, colours, positions and texts are in data/content/2027/scooters.json.
import * as T from 'three';
import { game } from '../core/state.js';
import { content, data } from '../core/loaded-data.js';
import { VEHICLES, fleet, nearVehicle, placeVehicle } from './vehicles.js';
import { DETAIL, LEVEL } from '../core/quality/levels.js';
import { PI, S, atan2, cos, cube, hypot, mesh, sin, tex } from '../core/renderer.js';
import { ball } from '../core/parts.js';
import { blob, hero, shadow } from '../people/people.js';
import { lineGap } from './district-life.js';
import { districts, inCore, inRing, outside, tileDistance, tileKey, tilesAround } from '../city/districts.js';
import { inHole, inRect, levelAt, stripHeight } from '../city/decks.js';
import { gapAt, segs } from './traffic.js';
import { dice } from '../city/facades.js';
import { BUS_STOPS } from './bus-data.js';
import { key } from '../ui/input.js';
import { heroShadow } from '../ui/camera.js';
import { audio, burst, gainNode, phone, playing, sfxBus, tone } from '../audio/sound.js';

export const rentalScooters = {};
export function setup() {
  {
    const { vehicle, liveries, lettering, model, parking, texts, tramTracks } = content.scooters;
    const SCOOTER = {
      ...vehicle,
      key: 'scooter',
      kind: 'scooter',
      bit: 0,
      standing: true,
      hl: vehicle.len / 2,
      hw: vehicle.wid / 2,
      rear: vehicle.len / 2,
    };
    VEHICLES.scooter = SCOOTER;

    const isScooter = (vehicle) => vehicle?.type === SCOOTER;
    const isDetailed = DETAIL.big;

    // ---------- Model ----------

    const TUBE_SIDES = isDetailed ? 10 : 6;
    const WHEEL_SEGMENTS = isDetailed ? 20 : 12;
    const TYRE_THICKNESS = 0.27;
    const TYRE_WIDTH = 0.1;
    const RIM_SHARE = 0.62;
    const SPOKES = 5;
    const UNIT_TUBE = new T.CylinderGeometry(0.5, 0.5, 1, TUBE_SIDES);
    const UNIT_TYRE = new T.TorusGeometry(1, TYRE_THICKNESS, 6, WHEEL_SEGMENTS);
    const UNIT_RIM = new T.TorusGeometry(1, 0.16, 4, WHEEL_SEGMENTS);

    // The picture holds one field per livery, one for the battery and a white one for all plain surfaces
    const FIELD_COLUMNS = 2;
    const FIELD_ROWS = 2;
    const FIELD_WIDTH = 128;
    const FIELD_HEIGHT = 64;
    const BATTERY_FIELD = 2;
    const WHITE_UV = [0.75, 0.2];

    function paintLettering(canvas, fillRect, width, height) {
      fillRect(0, 0, width, height, '#fff');
      canvas.textAlign = 'center';
      canvas.textBaseline = 'middle';
      canvas.font = lettering.font;
      const backgrounds = [...liveries.map((livery) => livery.paint), lettering.batteryColor];
      backgrounds.forEach((background, field) => {
        const left = (field % FIELD_COLUMNS) * FIELD_WIDTH;
        const top = Math.floor(field / FIELD_COLUMNS) * FIELD_HEIGHT;
        fillRect(left, top, FIELD_WIDTH, FIELD_HEIGHT, background);
        canvas.fillStyle = lettering.color;
        canvas.fillText(lettering.text, left + FIELD_WIDTH / 2, top + FIELD_HEIGHT / 2);
      });
    }

    const scooterMaterial = new T.MeshStandardMaterial({
      map: tex(FIELD_COLUMNS * FIELD_WIDTH, FIELD_ROWS * FIELD_HEIGHT, paintLettering),
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.5,
      metalness: 0.05,
    });

    // Collects triangles of many parts into one geometry, so that a scooter needs a single draw call
    function createBuilder() {
      const positions = [];
      const colors = [];
      const uvs = [];
      const tone = new T.Color();
      const corner = new T.Vector3();

      function addVertex(x, y, z, uv) {
        positions.push(x, y, z);
        colors.push(tone.r, tone.g, tone.b);
        uvs.push(...uv);
      }

      return {
        addGeometry(source, color, matrix) {
          const geometry = source.index ? source.toNonIndexed() : source;
          tone.set(color);
          for (let i = 0; i < geometry.attributes.position.count; i++) {
            corner.fromBufferAttribute(geometry.attributes.position, i).applyMatrix4(matrix);
            addVertex(corner.x, corner.y, corner.z, WHITE_UV);
          }
        },
        addQuad(color, corners, cornerUvs = []) {
          tone.set(color);
          for (const i of [0, 1, 2, 0, 2, 3]) {
            addVertex(...corners[i], cornerUvs[i] || WHITE_UV);
          }
        },
        addTriangle(color, corners) {
          tone.set(color);
          corners.forEach((point) => addVertex(...point, WHITE_UV));
        },
        finish() {
          const geometry = new T.BufferGeometry();
          geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
          geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
          geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
          geometry.computeVertexNormals();
          return geometry;
        },
      };
    }

    function placement(position, size, rotation = [0, 0, 0]) {
      const turn = new T.Quaternion().setFromEuler(new T.Euler(...rotation));
      return new T.Matrix4().compose(new T.Vector3(...position), turn, new T.Vector3(...size));
    }

    function addBox(builder, part) {
      const turn = part.turn || 0;
      builder.addGeometry(cube, part.color, placement(part.at, part.size, [part.tilt || 0, turn, 0]));
      if (part.mirrored) {
        const [x, y, z] = part.at;
        builder.addGeometry(cube, part.color, placement([-x, y, z], part.size, [part.tilt || 0, -turn, 0]));
      }
    }

    function addBall(builder, part) {
      builder.addGeometry(ball, part.color, placement(part.at, part.size));
    }

    function addSingleTube(builder, from, to, radius, color) {
      const fromVector = new T.Vector3(...from);
      const toVector = new T.Vector3(...to);
      const direction = toVector.clone().sub(fromVector).normalize();
      const length = fromVector.distanceTo(toVector);
      const position = fromVector.clone().add(toVector).multiplyScalar(0.5);
      const quaternion = new T.Quaternion();
      quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), direction);
      const scale = new T.Vector3(radius * 2, length, radius * 2);
      const matrix = new T.Matrix4();
      matrix.compose(position, quaternion, scale);
      builder.addGeometry(UNIT_TUBE, color, matrix);
    }

    function addTube(builder, part) {
      addSingleTube(builder, part.from, part.to, part.radius, part.color);
      if (part.mirrored) {
        const mirroredFrom = [-part.from[0], part.from[1], part.from[2]];
        const mirroredTo = [-part.to[0], part.to[1], part.to[2]];
        addSingleTube(builder, mirroredFrom, mirroredTo, part.radius, part.color);
      }
    }

    // Side view outline [z, y], extruded to both sides
    function addProfile(builder, { outline, halfWidth, color }) {
      const contour = outline.map(([z, y]) => new T.Vector2(z, y));
      for (const triangle of T.ShapeUtils.triangulateShape(contour, [])) {
        for (const x of [-halfWidth, halfWidth]) {
          builder.addTriangle(
            color,
            triangle.map((i) => [x, outline[i][1], outline[i][0]]),
          );
        }
      }
      outline.forEach(([z, y], i) => {
        const [nextZ, nextY] = outline[(i + 1) % outline.length];
        const edge = [
          [-halfWidth, y, z],
          [halfWidth, y, z],
          [halfWidth, nextY, nextZ],
          [-halfWidth, nextY, nextZ],
        ];
        builder.addQuad(color, edge);
      });
    }

    // Angle 0 points to the back of the scooter, a quarter turn points up
    function addMudguard(builder, { at, radius, width, start, sweep, color }) {
      const arc = new T.CylinderGeometry(1, 1, 1, TUBE_SIDES, 1, true, start, sweep);
      builder.addGeometry(arc, color, placement(at, [radius, width, radius], [0, 0, PI / 2]));
    }

    // The name reads from bottom to top on both sides, as on the real scooters
    function addLettering(builder, { at, size, tilt, background }, liveryIndex) {
      const field = background === 'battery' ? BATTERY_FIELD : liveryIndex;
      const [x, y, z] = at;
      const [length, height] = size;
      const margin = 0.02;
      const left = (field % FIELD_COLUMNS) / FIELD_COLUMNS + margin;
      const right = left + 1 / FIELD_COLUMNS - margin * 2;
      const bottom = 1 - (Math.floor(field / FIELD_COLUMNS) + 1) / FIELD_ROWS + margin;
      const top = bottom + 1 / FIELD_ROWS - margin * 2;
      for (const side of [-1, 1]) {
        const corner = (along, across) => [
          side * x,
          y + along * cos(tilt) - across * sin(tilt) * side,
          z + along * sin(tilt) + across * cos(tilt) * side,
        ];
        const corners = [
          corner(-length / 2, -height / 2),
          corner(length / 2, -height / 2),
          corner(length / 2, height / 2),
          corner(-length / 2, height / 2),
        ];
        builder.addQuad('#ffffff', corners, [
          [left, bottom],
          [right, bottom],
          [right, top],
          [left, top],
        ]);
      }
    }

    const PART_SHAPES = {
      box: addBox,
      ball: addBall,
      tube: addTube,
      profile: addProfile,
      mudguard: addMudguard,
      lettering: addLettering,
    };

    function addParts(builder, parts, liveryIndex) {
      const livery = liveries[liveryIndex];
      for (const part of parts) {
        if (part.onlyDetailed && !isDetailed) continue;
        const color = livery[part.color] || part.color;
        PART_SHAPES[part.shape](builder, { ...part, color }, liveryIndex);
      }
    }

    function addWheel(builder, { radius, y, z }, rimColor) {
      const { tyre, hub } = model.wheelColors;
      const outer = radius / (1 + TYRE_THICKNESS);
      const sideways = [0, PI / 2, 0];
      builder.addGeometry(UNIT_TYRE, tyre, placement([0, y, z], [outer, outer, TYRE_WIDTH], sideways));
      builder.addGeometry(
        UNIT_RIM,
        rimColor,
        placement([0, y, z], [radius * RIM_SHARE, radius * RIM_SHARE, TYRE_WIDTH * 1.1], sideways),
      );
      addSingleTube(builder, [-0.037, y, z], [0.037, y, z], 0.031, hub);
      for (let i = 0; i < SPOKES; i++) {
        const angle = (i / SPOKES) * PI * 2;
        const middle = radius * 0.34;
        const position = [0, y + cos(angle) * middle, z + sin(angle) * middle];
        builder.addGeometry(
          cube,
          rimColor,
          placement(position, [0.026, radius * 0.56, 0.024], [angle, 0, 0]),
        );
      }
    }

    function buildGeometry(addAll) {
      const builder = createBuilder();
      addAll(builder);
      return builder.finish();
    }

    // Parked scooters are one piece; the ridden one has a turning fork and wheels
    function createGeometries(livery, index) {
      const atOrigin = (wheel) => ({ ...wheel, y: 0, z: 0 });
      const [pivotX, pivotY, pivotZ] = model.steeringPivot;
      const fork = buildGeometry((builder) => addParts(builder, model.fork, index));
      return {
        parked: buildGeometry((builder) => {
          addParts(builder, [...model.body, ...model.fork, ...model.stand], index);
          addWheel(builder, model.frontWheel, livery.rim);
          addWheel(builder, model.rearWheel, livery.rim);
        }),
        body: buildGeometry((builder) => addParts(builder, model.body, index)),
        fork: fork.translate(-pivotX, -pivotY, -pivotZ),
        frontWheel: buildGeometry((builder) => addWheel(builder, atOrigin(model.frontWheel), livery.rim)),
        rearWheel: buildGeometry((builder) => addWheel(builder, atOrigin(model.rearWheel), livery.rim)),
      };
    }

    const geometries = liveries.map(createGeometries);

    // ---------- Drawing the parked scooters ----------

    const MAX_DRAWN = isDetailed ? 140 : 60;
    const SHADOW_SIZE_M = [0.62, 1.6];
    const SHADOW_HEIGHT_M = 0.03;

    function createInstances(geometry, material, castShadow) {
      const instances = new T.InstancedMesh(geometry, material, MAX_DRAWN);
      instances.count = 0;
      instances.frustumCulled = false;
      instances.matrixAutoUpdate = false;
      instances.castShadow = castShadow;
      instances.receiveShadow = castShadow;
      S.add(instances);
      return instances;
    }

    const shadowGeometry = new T.PlaneGeometry(...SHADOW_SIZE_M)
      .rotateX(-PI / 2)
      .translate(0, SHADOW_HEIGHT_M, 0);
    const parkedByLivery = geometries.map(({ parked }) => createInstances(parked, scooterMaterial, true));
    const parkedShadows = createInstances(shadowGeometry, blob, false);

    const distanceToPlayer = ({ x: otherX, z: otherZ }) => hypot(otherX - game.x, otherZ - game.z);

    function drawParkedScooters() {
      const nearestFirst = scooters
        .filter((scooter) => scooter.isShown && scooter !== game.ride)
        .sort((first, second) => distanceToPlayer(first) - distanceToPlayer(second))
        .slice(0, MAX_DRAWN);
      const layers = [...parkedByLivery, parkedShadows];
      layers.forEach((layer) => {
        layer.count = 0;
      });
      for (const scooter of nearestFirst) {
        scooter.group.updateMatrix();
        for (const layer of [parkedByLivery[scooter.livery], parkedShadows]) {
          layer.setMatrixAt(layer.count++, scooter.group.matrix);
        }
      }
      layers.forEach((layer) => {
        layer.instanceMatrix.needsUpdate = true;
      });
    }

    // ---------- The ridden scooter ----------

    const ridden = new T.Group();
    const steering = new T.Group();
    const riddenParts = {
      body: mesh(geometries[0].body, scooterMaterial, 0, 0, 0, ridden),
      fork: mesh(geometries[0].fork, scooterMaterial, 0, 0, 0, steering),
      frontWheel: mesh(geometries[0].frontWheel, scooterMaterial, 0, 0, 0, steering),
      rearWheel: mesh(
        geometries[0].rearWheel,
        scooterMaterial,
        0,
        model.rearWheel.y,
        model.rearWheel.z,
        ridden,
      ),
    };
    steering.position.set(...model.steeringPivot);
    riddenParts.frontWheel.position.set(0, model.frontWheel.y, model.frontWheel.z).sub(steering.position);
    ridden.add(steering);
    ridden.visible = false;
    shadow(ridden, SHADOW_SIZE_M[0] * 1.2, SHADOW_SIZE_M[1]);
    S.add(ridden);

    // ---------- Where scooters may stand ----------

    // Roads with traffic need enough room for a bus that passes close to the kerb
    const TRAFFIC_ROADS = new Set([
      'motorway',
      'trunk',
      'primary',
      'secondary',
      'tertiary',
      'residential',
      'unclassified',
      'living_street',
    ]);
    const TRAFFIC_MIN_M = 3.45;
    const KERB_GAP_M = 0.7;
    const PATH_GAP_M = 0.45;
    const SERVICE_ROAD_MIN_M = 2.1;
    const RAIL_MIN_M = 2.6;
    const TRAM_MIN_M = 3.6;
    const STEPS_MIN_M = 2.4;
    const LANE_MIN_M = 2.1;
    // Free space to walls keeps doors and shop windows clear
    const WALL_GAP_M = 1.15;
    const WALL_GAP_AT_ENDS_M = 0.75;
    const MAX_STEP_M = 0.12;
    const ROW_SPACING_M = 0.62;
    const GROUP_DISTANCE_M = 4;
    const SEARCH_STEP_M = 1.5;
    const RIDE_OFF_CHECK_M = 12;
    const WIDE_SEARCH_M = 34;
    const NARROW_SEARCH_M = 22;
    const FORBIDDEN_SURFACES = new Set(['water', 'pitch', 'track', 'sand', 'garden', 'wood']);
    const NO_WALKWAY = new Set(['rail', 'tram', 'steps']);

    // How far beside a street or path a scooter may stand, by surface. Everything farther away is private ground
    function reachBesideWay(surface, isOldTown) {
      if (isOldTown || surface === 'paved' || surface === 'gravel') return 7;
      return surface === 'grass' ? 1.6 : 2.1;
    }

    function minimumDistance({ kind, halfWidth }) {
      if (TRAFFIC_ROADS.has(kind)) return Math.max(halfWidth + KERB_GAP_M, TRAFFIC_MIN_M);
      const fixed = { service: SERVICE_ROAD_MIN_M, rail: RAIL_MIN_M, tram: TRAM_MIN_M, steps: STEPS_MIN_M };
      return fixed[kind] || halfWidth + PATH_GAP_M;
    }

    const distanceToWay = (way, x, z) => lineGap(way.x1, way.z1, way.x2, way.z2, x, z);

    // Calls visit(x1, z1, x2, z2, kind) for every piece of street, path and track around a place
    function visitWays(centreX, centreZ, radius, visit) {
      for (const track of tramTracks) {
        for (let i = 2; i < track.length; i += 2) {
          visit(track[i - 2], track[i - 1], track[i], track[i + 1], 'tram');
        }
      }
      for (const [, points, isBridge, kind] of data) {
        if (isBridge || !parking.halfWidths[kind]) continue;
        for (let i = 1; i < points.length; i++) {
          visit(...points[i - 1], ...points[i], kind);
        }
      }
      for (const key of tilesAround(centreX, centreZ, radius)) {
        visitTileWays(districts.tiles.get(key), visit);
      }
    }

    function visitTileWays(tile, visit) {
      if (!tile?.ground) return;
      const visitLine = (points, kind) => {
        for (let i = 2; i < points.length; i += 2) {
          const [x1, z1, x2, z2] = points.slice(i - 2, i + 2);
          visit(tile.cx + x1 / 100, tile.cz + z1 / 100, tile.cx + x2 / 100, tile.cz + z2 / 100, kind);
        }
      };
      for (const [, kind, , , points] of tile.roads) visitLine(points, kind.replace('_link', ''));
      for (const [, points] of tile.rails) visitLine(points, 'rail');
    }

    function waysAround(centreX, centreZ, radius) {
      const ways = [];
      visitWays(centreX, centreZ, radius, (x1, z1, x2, z2, kind) => {
        const isNear =
          Math.min(x1, x2) < centreX + radius &&
          Math.max(x1, x2) > centreX - radius &&
          Math.min(z1, z2) < centreZ + radius &&
          Math.max(z1, z2) > centreZ - radius;
        if (!isNear) return;
        const halfWidth = parking.halfWidths[kind] || parking.halfWidths.service;
        ways.push({ x1, z1, x2, z2, kind, halfWidth });
      });
      return ways;
    }

    function surfaceAt(x, z) {
      const tile = inCore(x, z) ? null : districts.tiles.get(tileKey(x, z));
      if (!tile?.ground) return '';
      const tileX = (x - tile.cx) * 100;
      const tileZ = (z - tile.cz) * 100;
      let surface = '';
      for (const [kind, rings] of tile.areas) {
        const crossings = rings.filter((ring) => inRing(ring, tileX, tileZ)).length;
        if (crossings % 2) surface = kind;
      }
      return surface;
    }

    function isOnBridgeOrUnderpass(x, z) {
      const level = levelAt(x, z);
      if (!level) return false;
      return (
        inHole(level, x, z) ||
        level.strips.some((strip) => stripHeight(strip, x, z) !== null) ||
        level.walls.some((wall) => inRect(wall, x, z))
      );
    }

    const oldTownLanes = segs
      .filter((lane) => lane.lane && inCore(lane.x[0], lane.z[0]))
      .flatMap((lane) => Array.from(lane.x, (laneX, i) => [laneX, lane.z[i]]));

    function isOnOldTownLane(x, z) {
      return inCore(x, z) && oldTownLanes.some(([laneX, laneZ]) => hypot(laneX - x, laneZ - z) < LANE_MIN_M);
    }

    function isPointFree(x, z, wallGap, height, ways) {
      return (
        gapAt(x, z) >= wallGap &&
        Math.abs(game.ground(x, z) - height) <= MAX_STEP_M &&
        ways.every((way) => distanceToWay(way, x, z) >= minimumDistance(way)) &&
        !isOnBridgeOrUnderpass(x, z) &&
        !isOnOldTownLane(x, z)
      );
    }

    // Nobody is blocked here: clear of houses, lanes, tracks, stairs and the middle of paths, but still beside a way
    function canStandAt(x, z, angle, ways) {
      if (outside(x, z)) return false;
      const height = game.ground(x, z);
      for (const offset of [-SCOOTER.hl, 0, SCOOTER.hl]) {
        const wallGap = offset ? WALL_GAP_AT_ENDS_M : WALL_GAP_M;
        if (!isPointFree(x + sin(angle) * offset, z - cos(angle) * offset, wallGap, height, ways))
          return false;
      }
      const surface = surfaceAt(x, z);
      if (FORBIDDEN_SURFACES.has(surface)) return false;
      const reach = reachBesideWay(surface, inCore(x, z));
      return ways.some(
        (way) => !NO_WALKWAY.has(way.kind) && distanceToWay(way, x, z) - way.halfWidth < reach,
      );
    }

    // ---------- Finding a place for a group ----------

    const scooters = [];

    const pickCount = ([least, most], random) => least + Math.floor(random() * (most - least + 1));

    const isNearList = (list, x, z, distance) =>
      list.some((other) => hypot(other.x - x, other.z - z) < distance);

    function plannedGroups() {
      const planned = [];
      for (const zone of parking.zones) {
        const count = pickCount(parking.zoneCount, dice(zone.x * 7 + zone.z * 13));
        planned.push({ x: zone.x, z: zone.z, count, radius: WIDE_SEARCH_M });
      }
      for (const place of parking.places) planned.push({ ...place, radius: WIDE_SEARCH_M });
      for (const single of parking.singles) planned.push({ ...single, radius: NARROW_SEARCH_M });
      BUS_STOPS.forEach(([, stopX, stopZ], i) => {
        const random = dice(i * 131 + 17);
        if (random() < parking.busStopShare && !isNearList(planned, stopX, stopZ, 40)) {
          planned.push({
            x: stopX,
            z: stopZ,
            count: pickCount(parking.busStopCount, random),
            radius: NARROW_SEARCH_M,
          });
        }
      });
      return planned;
    }

    const waitingGroups = plannedGroups();
    const plannedTiles = new Set();
    const QUARTER_STREET = /^(residential|tertiary|living_street|pedestrian|unclassified)/;
    const MIN_HOUSES_IN_QUARTER = 12;

    // Residential areas have no parking zones in the data: a few scooters stand beside their streets
    function planQuarter(tile) {
      plannedTiles.add(tile.key);
      const random = dice(tile.i * 977 + tile.j * 3571 + 40);
      const streets = tile.roads.filter(([, kind, isBridge]) => !isBridge && QUARTER_STREET.test(kind));
      if (tile.houses.length < MIN_HOUSES_IN_QUARTER || !streets.length) return;
      for (let attempt = 0; attempt < 2; attempt++) {
        if (random() > parking.streetShare) continue;
        const points = streets[Math.floor(random() * streets.length)][4];
        const i = Math.floor((random() * points.length) / 2) * 2;
        const x = tile.cx + points[i] / 100;
        const z = tile.cz + points[i + 1] / 100;
        if (isNearList(waitingGroups, x, z, 45) || isNearList(scooters, x, z, 45)) continue;
        waitingGroups.push({ x, z, count: pickCount(parking.streetCount, random), radius: NARROW_SEARCH_M });
      }
    }

    // Direction of the nearest walkway and the distance to its edge
    function nearestWalkway(walkways, x, z) {
      let edgeDistance = Infinity;
      let angle = 0;
      for (const way of walkways) {
        const distance = distanceToWay(way, x, z) - way.halfWidth;
        if (distance < edgeDistance) {
          edgeDistance = distance;
          angle = atan2(way.x2 - way.x1, way.z1 - way.z2);
        }
      }
      return { edgeDistance, angle };
    }

    // Candidates around the wanted place, nearest first. Generators let the search pause between two pictures
    function* findCandidates({ x: wantedX, z: wantedZ, radius }, walkways) {
      const candidates = [];
      for (let dx = -radius; dx <= radius; dx += SEARCH_STEP_M) {
        for (let dz = -radius; dz <= radius; dz += SEARCH_STEP_M) {
          const distance = hypot(dx, dz);
          if (distance > radius) continue;
          const x = wantedX + dx;
          const z = wantedZ + dz;
          const { edgeDistance, angle } = nearestWalkway(walkways, x, z);
          if (edgeDistance > PATH_GAP_M && edgeDistance < reachBesideWay('paved')) {
            candidates.push({ x, z, distance, angle, wallGap: null });
          }
        }
        yield;
      }
      return candidates.sort((first, second) => first.distance - second.distance);
    }

    function rowAt(x, z, angle, count) {
      return Array.from({ length: count }, (_, i) => {
        const offset = (i - (count - 1) / 2) * ROW_SPACING_M;
        return [x + cos(angle) * offset, z + sin(angle) * offset];
      });
    }

    // Rows stand across the way like in a bicycle rack, single scooters along it
    function findRow(candidate, count, ways) {
      const turns = count > 1 ? [PI / 2, 0] : [0, PI / 2];
      for (const turn of turns) {
        const angle = candidate.angle + turn;
        const row = rowAt(candidate.x, candidate.z, angle, count);
        // The ends fail most often, so they are checked first
        const endsFirst = [row[0], row[count - 1], ...row.slice(1, -1)];
        if (endsFirst.every(([x, z]) => canStandAt(x, z, angle, ways))) return { row, angle };
      }
      return null;
    }

    function freeWayAhead(x, z, angle) {
      let distance = 0;
      while (
        distance < RIDE_OFF_CHECK_M &&
        gapAt(x + sin(angle) * distance, z - cos(angle) * distance) > SCOOTER.wid
      ) {
        distance += SEARCH_STEP_M;
      }
      return distance;
    }

    // The front points to the open side, so that the player can ride off without turning
    function parkRow({ row, angle }, random) {
      const jitter = (size) => (random() - 0.5) * size;
      const [x0, z0] = row[0];
      const facing = freeWayAhead(x0, z0, angle) >= freeWayAhead(x0, z0, angle + PI) ? angle : angle + PI;
      for (const [x, z] of row) {
        const livery = random() < liveries[0].share ? 0 : 1;
        scooters.push(createScooter(x + jitter(0.06), z + jitter(0.06), facing + jitter(0.16), livery));
      }
    }

    // Tries the whole group first and then smaller ones
    function* parkGroup(group) {
      const random = dice(Math.round(group.x * 7 + group.z * 13));
      const ways = waysAround(group.x, group.z, group.radius + 8);
      const walkways = ways.filter((way) => !NO_WALKWAY.has(way.kind));
      yield;
      const candidates = yield* findCandidates(group, walkways);
      for (let count = group.count; count > 0; count = count > 3 ? count - 2 : count - 1) {
        for (const candidate of candidates) {
          yield;
          candidate.wallGap ??= gapAt(candidate.x, candidate.z);
          if (candidate.wallGap < WALL_GAP_M) continue;
          if (isNearList(scooters, candidate.x, candidate.z, GROUP_DISTANCE_M)) continue;
          const found = findRow(candidate, count, ways);
          if (found) {
            parkRow(found, random);
            return;
          }
        }
      }
    }

    // "front" points to the scooter itself: traffic.js never takes vehicles with a front part back into traffic.
    // "left" marks it as parked, so that nobody drives or moves it
    function createScooter(x, z, angle, livery) {
      const scooter = {
        type: SCOOTER,
        group: new T.Object3D(),
        x,
        z,
        a: angle,
        v: 0,
        ai: null,
        left: 1,
        livery,
        wasRidden: false,
        isInFleet: false,
        isShown: false,
      };
      scooter.front = scooter;
      return scooter;
    }

    // ---------- Keeping the surroundings of the player up to date ----------

    const DRAW_DISTANCE_M = { gut: 170, mittel: 120, niedrig: 75 }[LEVEL];
    const SEARCH_AHEAD_M = 40;
    const FLEET_DISTANCE_M = 50;
    const FLEET_DISTANCE_RIDDEN_M = 170;
    const UPDATE_INTERVAL_MS = 300;
    const SEARCH_BUDGET_MS = isDetailed ? 3 : 2;
    let search = null;
    let nextUpdate = 0;
    let needsRedraw = true;
    let lastRidden = null;

    const isGroundLoaded = (x, z) => inCore(x, z) || !!districts.tiles.get(tileKey(x, z))?.ground;

    function planNearbyQuarters() {
      for (const tile of districts.tiles.values()) {
        if (
          tile.ground &&
          !plannedTiles.has(tile.key) &&
          tileDistance(tile, game.x, game.z) < DRAW_DISTANCE_M
        )
          planQuarter(tile);
      }
    }

    function startNextSearch() {
      const isReady = (group) =>
        distanceToPlayer(group) < DRAW_DISTANCE_M + SEARCH_AHEAD_M &&
        tilesAround(group.x, group.z, group.radius + 4).every((key) => districts.tiles.get(key)?.ground);
      const ready = waitingGroups.filter(isReady);
      if (!ready.length) return;
      const nearest = ready.reduce((best, group) =>
        distanceToPlayer(group) < distanceToPlayer(best) ? group : best,
      );
      waitingGroups.splice(waitingGroups.indexOf(nearest), 1);
      search = parkGroup(nearest);
    }

    function continueSearch() {
      const end = performance.now() + SEARCH_BUDGET_MS;
      while (search && performance.now() < end) {
        if (!search.next().done) continue;
        search = null;
        nextUpdate = 0;
      }
    }

    // Near scooters belong to the fleet: only then people, cars and the player notice them
    function updateFleet(scooter) {
      const reach = scooter.wasRidden ? FLEET_DISTANCE_RIDDEN_M : FLEET_DISTANCE_M;
      const isNear = distanceToPlayer(scooter) < reach;
      if (isNear === scooter.isInFleet) return;
      scooter.isInFleet = isNear;
      if (isNear) fleet.push(scooter);
      else fleet.splice(fleet.indexOf(scooter), 1);
    }

    function updateVisibility(scooter) {
      const shouldShow = distanceToPlayer(scooter) < DRAW_DISTANCE_M && isGroundLoaded(scooter.x, scooter.z);
      if (shouldShow === scooter.isShown) return;
      if (shouldShow) {
        placeVehicle(scooter);
        // Right after a jump the camera is still at the old place and placeVehicle skips the scooter: try again
        if (!scooter.group.visible) {
          nextUpdate = 0;
          return;
        }
      }
      scooter.isShown = shouldShow;
      needsRedraw = true;
    }

    function updateSurroundings() {
      continueSearch();
      const now = performance.now();
      if (now < nextUpdate) return;
      nextUpdate = now + UPDATE_INTERVAL_MS;
      planNearbyQuarters();
      if (!search) startNextSearch();
      for (const scooter of scooters) {
        if (scooter === game.ride) continue;
        updateFleet(scooter);
        updateVisibility(scooter);
      }
    }

    function putBackOnGround(scooter) {
      scooter.group = new T.Object3D();
      scooter.wasRidden = true;
      scooter.isShown = true;
      placeVehicle(scooter);
    }

    function takeOver(scooter) {
      scooter.group = ridden;
      for (const [name, part] of Object.entries(riddenParts))
        part.geometry = geometries[scooter.livery][name];
    }

    // Called once per picture, before the vehicles get their position
    rentalScooters.update = () => {
      updateSurroundings();
      const current = isScooter(game.ride) ? game.ride : null;
      if (current !== lastRidden) {
        if (lastRidden) putBackOnGround(lastRidden);
        if (current) takeOver(current);
        lastRidden = current;
        needsRedraw = true;
      }
      ridden.visible = !!current;
      if (needsRedraw) {
        needsRedraw = false;
        drawParkedScooters();
      }
    };

    // ---------- The player on the deck ----------

    const FULL_LEAN_MPS = 5;
    const LEAN_RAD = 0.2;
    const RIDER_EXTRA_LEAN = 0.35;
    const STEERING_RAD = 0.42;
    const STEERING_LESS_AT_SPEED_RAD = 0.24;
    const ARM_LENGTH_M = 0.6;
    const NOD_RAD = 0.07;
    const NOD_PUSH_RAD = 0.05;
    const NOD_BRAKE_RAD = -0.06;
    const KNEE_DIP_M = 0.045;
    const KNEE_DIP_AT_SPEED_M = 0.02;
    const FRONT_LEG = { hip: -0.47, knee: 0.52 };
    const REAR_LEG = { hip: -0.02, knee: 0.36 };
    const LEGS_TOGETHER_RAD = 0.05;
    const steeringAxis = new T.Vector3(0, cos(model.steeringLean), sin(model.steeringLean));
    const toRider = new T.Matrix4();
    const grip = new T.Vector3();
    let steeringAngle = 0;
    let wheelDistance = 0;
    let riderNod = 0;
    let isPosed = false;

    function resetPose() {
      if (!isPosed) return;
      isPosed = false;
      for (const { hip, arm } of hero.limbs) {
        hip.rotation.z = 0;
        arm.rotation.z = 0;
        arm.scale.y = 1;
      }
    }

    function moveSteeringAndWheels(dt, speedShare) {
      const wanted = game.steerNow * (STEERING_RAD - STEERING_LESS_AT_SPEED_RAD * speedShare);
      steeringAngle += (wanted - steeringAngle) * Math.min(1, dt * 12);
      wheelDistance += game.v * dt;
      steering.quaternion.setFromAxisAngle(steeringAxis, -steeringAngle);
      riddenParts.frontWheel.rotation.x = -wheelDistance / model.frontWheel.radius;
      riddenParts.rearWheel.rotation.x = -wheelDistance / model.rearWheel.radius;
    }

    function wantedNod() {
      if (key('Space')) return NOD_BRAKE_RAD;
      return key('KeyW', 'ArrowUp') ? NOD_PUSH_RAD : 0;
    }

    // The scooter drives towards -z, the figure looks towards +z: half a turn between them mirrors tilt and lean
    function placeRider(dt, lean, speedShare) {
      const figure = hero.group;
      const dip = (KNEE_DIP_M + KNEE_DIP_AT_SPEED_M * speedShare) * figure.scale.y;
      riderNod += (wantedNod() - riderNod) * Math.min(1, dt * 5);
      figure.position.set(0, model.deckHeight - dip, model.riderZ).applyMatrix4(ridden.matrix);
      figure.rotation.set(
        NOD_RAD + riderNod - ridden.rotation.x,
        ridden.rotation.y + PI,
        lean * RIDER_EXTRA_LEAN - ridden.rotation.z,
        'YXZ',
      );
      figure.updateMatrix();
      heroShadow.position.y = -9;
    }

    function placeLeg({ hip, knee, s: side }) {
      const leg = side > 0 ? FRONT_LEG : REAR_LEG;
      hip.rotation.x = leg.hip - NOD_RAD - riderNod;
      hip.rotation.z = -side * LEGS_TOGETHER_RAD;
      knee.rotation.x = leg.knee;
    }

    // Points the straight arm at its grip and fits its length, which also works for figures of another size
    function placeArm({ arm, s: side }) {
      grip.set(-side * model.gripX, model.gripY, model.gripZ).sub(steering.position);
      grip.applyQuaternion(steering.quaternion).add(steering.position);
      grip.applyMatrix4(ridden.matrix).applyMatrix4(toRider).sub(arm.position);
      const distance = grip.length();
      arm.rotation.x = atan2(-grip.z, -grip.y);
      arm.rotation.z = Math.asin(grip.x / distance);
      arm.scale.y = Math.max(0.6, Math.min(1.25, distance / ARM_LENGTH_M));
    }

    // Called after the vehicles got their position. Returns false when the player is not on a scooter
    rentalScooters.poseRider = (dt) => {
      if (!isScooter(game.ride)) {
        resetPose();
        return false;
      }
      isPosed = true;
      const speedShare = Math.min(1, Math.abs(game.v) / FULL_LEAN_MPS);
      const lean = game.steerNow * speedShare * LEAN_RAD;
      moveSteeringAndWheels(dt, speedShare);
      ridden.rotation.z -= lean;
      ridden.updateMatrix();
      placeRider(dt, lean, speedShare);
      toRider.copy(hero.group.matrix).invert();
      for (const limbs of hero.limbs) {
        placeLeg(limbs);
        placeArm(limbs);
      }
      return true;
    };

    // ---------- Sound ----------

    const HUM_VOICES = [
      { wave: 'triangle', ratio: 1, volume: 0.5 },
      { wave: 'sine', ratio: 2.01, volume: 0.3 },
      { wave: 'sine', ratio: 5.03, volume: 0.12 },
    ];
    const HUM_BASE_HZ = 95;
    const HUM_HZ_PER_MPS = 34;
    const HUM_COASTING = 0.45;
    const HUM_PHONE_BOOST = 1.6;
    let hum = null;

    function createHum() {
      const volume = gainNode(0, sfxBus);
      const softener = audio.createBiquadFilter();
      softener.type = 'lowpass';
      softener.frequency.value = 1500;
      softener.connect(volume);
      const voices = HUM_VOICES.map(({ wave, ratio, volume: share }) => {
        const oscillator = audio.createOscillator();
        oscillator.type = wave;
        oscillator.connect(gainNode(share, softener));
        oscillator.start();
        return { oscillator, ratio };
      });
      return { volume, voices };
    }

    // Quiet electric motor, higher with more speed. Called by soundTick in sound.js
    rentalScooters.hum = (isOn) => {
      if (!hum && !isOn) return;
      hum ||= createHum();
      const speed = Math.abs(game.v);
      for (const { oscillator, ratio } of hum.voices) {
        oscillator.frequency.setTargetAtTime(
          (HUM_BASE_HZ + speed * HUM_HZ_PER_MPS) * ratio,
          audio.currentTime,
          0.07,
        );
      }
      const load = key('KeyW', 'ArrowUp') ? 1 : HUM_COASTING;
      const loudness =
        (0.012 + 0.03 * Math.min(1, speed / SCOOTER.top)) * load * (phone ? HUM_PHONE_BOOST : 1);
      hum.volume.gain.setTargetAtTime(isOn && speed > 0.15 ? loudness : 0, audio.currentTime, 0.09);
    };

    // Bicycle bell: two strokes with bright overtones
    const BELL_TONES = [
      { frequency: 2093, volume: 0.11, ring: 0.5 },
      { frequency: 4230, volume: 0.05, ring: 0.3 },
      { frequency: 5610, volume: 0.025, ring: 0.16 },
    ];
    const BELL_STROKES_S = [0, 0.17];

    rentalScooters.ring = () => {
      if (!playing()) return;
      for (const delay of BELL_STROKES_S) {
        for (const { frequency, volume, ring } of BELL_TONES) {
          tone(sfxBus, 'sine', frequency, audio.currentTime + delay, 0.01, volume, { r: ring, a: 0.002 });
        }
      }
    };

    // Click of the stand and two notes from the lock: up when rented, down when returned
    rentalScooters.lockSound = (isRented) => {
      if (!playing()) return;
      const start = audio.currentTime;
      burst(sfxBus, start, 0.05, 0.16, 'bandpass', 1700, 1.4);
      burst(sfxBus, start + 0.07, 0.04, 0.1, 'bandpass', 900, 1.2);
      const notes = isRented ? [880, 1320] : [1180, 790];
      notes.forEach((frequency, i) =>
        tone(sfxBus, 'sine', frequency, start + 0.14 + i * 0.1, 0.07, 0.05, { r: 0.08 }),
      );
    };

    // ---------- Buttons, help line and small map ----------

    const DOT_COLOR = '#35b6ff';
    const DOT_RADIUS = 2.2;
    const DOT_RADIUS_RIDDEN = 3.4;
    const MAP_RANGE_M = 80;

    // A scooter has no car radio. This file loads before radio.js, so its key never arrives there
    addEventListener('keydown', (event) => {
      if (event.code === 'KeyT' && isScooter(game.ride)) event.stopImmediatePropagation();
    });

    const isNextToScooter = () =>
      !game.drive && document.getElementById('big').hidden && isScooter(nearVehicle());

    const helpForOthers = game.busHelp;
    game.busHelp = () => {
      if (isScooter(game.ride))
        return `<strong>E</strong>　${texts.leave}　　<strong>H</strong>　${texts.ring}`;
      return isNextToScooter() ? `<strong>E</strong>　${texts.rent}` : helpForOthers();
    };

    const labelButtonsForOthers = game.busButtons;
    game.busButtons = (enterButton, secondButton) => {
      labelButtonsForOthers(enterButton, secondButton);
      const isRiding = isScooter(game.ride);
      if (isRiding) enterButton.textContent = texts.leaveButton;
      else if (isNextToScooter()) enterButton.textContent = texts.rentButton;
      document.querySelector('#tc .bN').textContent = isRiding ? texts.ringButton : texts.hornButton;
      document.querySelector('#tc .bT').style.display = isRiding ? 'none' : '';
    };

    rentalScooters.drawOnMap = (canvas) => {
      if (game.drive) return;
      canvas.fillStyle = DOT_COLOR;
      canvas.strokeStyle = '#fff';
      canvas.lineWidth = 0.8;
      for (const scooter of scooters) {
        if (!scooter.isShown || distanceToPlayer(scooter) > MAP_RANGE_M) continue;
        canvas.beginPath();
        canvas.arc(scooter.x, scooter.z, scooter.wasRidden ? DOT_RADIUS_RIDDEN : DOT_RADIUS, 0, PI * 2);
        canvas.fill();
        canvas.stroke();
      }
    };

    // Read by the test scripts
    rentalScooters.list = scooters;
  }
}
