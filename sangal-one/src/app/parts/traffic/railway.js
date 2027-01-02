// SANGAL ONE · Appenzeller Bahn: Gleis, Fahrleitung, Haltestellen und die Züge der Linien S21 und S22 nach Fahrplan, Mitfahren mit E
// Gleise und Haltestellen stehen in railway-data.js. Jeder Zug fährt nach der Uhr; gezeichnet und gebremst wird nur, was in der Nähe ist
import { isInOutline as inRing } from '../../../shared/geometry';
import { LAMP } from '../../../world/vehicles/car-body';
import { rectDistance } from '../../../domain/traffic/vehicle';
import { releaseTraffic } from '../../../domain/traffic/path';
import { parts } from '../parts';
import { game } from '../core/state';
import { content } from '../core/loaded-data';
import { TrainBody } from '../../../world/vehicles/train-body';
import { RailSounds } from '../../../audio/rail-sounds';
import { TrackClearance } from '../../transit/track-clearance';
import { TrainRide } from '../../transit/train-ride';
import { TrainService } from '../../transit/train-service';
import { createRailScene } from '../../../world/transit/create-scene';
import { createRailMaterials } from '../../../world/transit/rail-materials';
import { PlatformDrawer } from '../../../world/transit/platform-mesh';
import { RailTiles } from '../../../world/transit/rail-tiles';
import { TrackBuilder } from '../../../world/transit/track-mesh';
import { createTunnelTube } from '../../../world/transit/tunnel-mesh';
import { outsideHill, tilesAroundRoadbed } from '../../../domain/transit/track-tiles';
import { createRailNetwork } from '../../../domain/transit/rail-network';
import { cellKey } from '../../../domain/transit/track-pairs';
import { isTrainComing } from '../../../domain/transit/rail-rules';
import { tripState } from '../../../domain/transit/timetable';
import { trackBeside, trackSpot } from '../../../domain/transit/track';

export let onRails, railwayStep, railAhead, railway;
export function setup() {
  {
    const service = content.rail.service,
      said = (r) => service.texts.ride.replace('{ref}', r.ref).replace('{destination}', r.dest),
      LEN = service.train.length,
      HALF = 1.2,
      NEAR = Math.min(420, parts.districts.VIEW.load * 0.95);
    const net = createRailNetwork(content.rail, {
      isInTown: parts.districts.inCore,
      groundAt: (x, z) => game.ground(x, z),
    });
    // The drawing code below still reads the tracks with the old field names
    const LINES = net.tracks.map((track) => ({ ...track, n: track.count })),
      [EAST] = LINES,
      { twin, single } = net.pair,
      SINGLES = net.sections,
      CELLS = net.cells,
      cell = cellKey,
      spot = trackSpot,
      beside = trackBeside;
    onRails = net.isOnRails;

    // ---------- Fahrplan ----------
    const STOPS = net.stops.map((stop, i) => ({
        name: stop.name,
        outer: content.rail.stops[i].outer,
        kind: content.rail.stops[i].kind,
        at: stop.at,
      })),
      PERIOD = net.schedule.period,
      START = net.schedule.start,
      pause = net.schedule.pauses,
      halted = new Map(),
      // Stops in the old shape: h is the stop, s the point where the tail stands
      oldHalt = (halt) => {
        if (!halt) return null;
        if (!halted.has(halt))
          halted.set(halt, { h: STOPS.find((h) => h.name == halt.stop.name), s: halt.at });
        return halted.get(halt);
      },
      PLAN = net.schedule.plans.map((plan) => ({
        v: plan.speed,
        halts: plan.halts.map(oldHalt),
        arrive: plan.arrive,
        leave: plan.leave,
        total: plan.total,
      })),
      scratch = { at: 0, speed: 0, halt: null, rest: 0 };
    // Stelle und Tempo zu einer Fahrzeit
    function atTime(d, tau, o) {
      tripState(net.schedule.plans[d], tau, scratch);
      o.s = scratch.at;
      o.v = scratch.speed;
      o.halt = oldHalt(scratch.halt);
      o.rest = scratch.rest;
    }

    // ---------- Züge ----------
    const TRAIN = {
      key: 'bus',
      bit: 4,
      kind: 'tango',
      name: 'Zug der Appenzeller Bahnen',
      wid: HALF * 2,
      hw: HALF,
      hgt: 3.7,
      wb: 4,
      acc: 1,
      top: 17,
      turn: 0,
      bite: 0,
      quick: 1,
      grip: 6,
      brake: 3,
      cam: 16,
      tone: 0.3,
      rear: 5,
    };
    const BUSY = { path: [], hold: [], stuck: 0, wait: 0, from: 0, to: 0, at: 0, back: 0, rub: 0 },
      body = new TrainBody({
        scene: parts.renderer.S,
        tracks: net.tracks,
        bodywork: () => parts.vehicles.bodywork(),
        get paintwork() {
          return parts.vehicles.paintwork;
        },
        signTexture: () => parts.renderer.tex(1024, 512, () => {}, true),
        shadow: (parent, width, depth) => parts.people.shadow(parent, width, depth),
        detailed: parts.levels.DETAIL.big,
        get lamp() {
          return LAMP;
        },
        cameraPosition: parts.renderer.C.position,
        unitNames: service.unitNames,
        rideText: said,
        vehicleType: TRAIN,
        driverAi: BUSY,
      });
    // ---------- Fahrbetrieb ----------
    const sounds = new RailSounds({
        isPlaying: () => parts.sound.playing(),
        currentTime: () => parts.sound.audio.currentTime,
        nearness: (x, z, range) => parts.sound.nearness(x, z, range),
        bellTone: (f, start, vol, release) =>
          parts.sound.tone(parts.sound.sfxBus, 'sine', f, start, 0.02, vol, { r: release, a: 0.002 }),
        noiseLoop: (type, f, q) => {
          const loop = parts.sound.noiseLoop(type, f, q);
          return { gain: loop.g.gain, frequency: loop.b.frequency };
        },
      }),
      doorSound = () => {
        if (typeof parts.sound.sfxDoor == 'function') parts.sound.sfxDoor();
      },
      railGame = {
        player: game,
        fleet: parts.vehicles.fleet,
        get ownCar() {
          return parts.vehicles.ownCar;
        },
        groundAt: (x, z) => game.ground(x, z),
        feetHeight: () => parts.decks.feet(),
        rectDistance: (car, x, z) => rectDistance(car, x, z),
        isSeen: (car) => parts.traffic.seenCar(car.x, car.z, car.a, car.type.hl),
        enterTraffic: (car, flag) => parts.traffic.enterTraffic(car, flag),
        releaseTraffic: (car) => releaseTraffic(car),
        isPoseFree: (car, x, z, heading) => parts.vehicles.poseFree(car, x, z, heading),
        clearPeople: (car, x, z, heading) => parts.reactions.clearPeople(car, x, z, heading),
        isPersonNear: (x, z, radius) =>
          parts.people.people.some(
            (p) => p.group.visible && Math.hypot(p.group.position.x - x, p.group.position.z - z) < radius,
          ),
        now: () => performance.now(),
        ring: (run, count) => {
          const [x, , z] = spot(LINES[run.dir], run.s);
          sounds.ring({ x, z }, game.passenger?.rail?.run === run, count);
        },
        doorSound,
      },
      trains = new TrainService({
        service,
        tracks: net.tracks,
        schedule: net.schedule,
        singles: SINGLES,
        game: railGame,
        body,
        clearance: new TrackClearance(net.tracks, railGame, HALF, net.isOnRails),
        nearLimit: NEAR,
      }),
      { runs, near, pool } = trains,
      newModel = () => body.create(),
      dress = (m, r) => body.dress(m, r),
      pose = (m, r) => body.pose(m, r),
      undress = (m) => trains.undress(m);
    railwayStep = (dt) => {
      if (!dt) return;
      trains.step(dt);
      if (game.passenger?.rail) ride.carry();
      sounds.update(
        near
          .filter((r) => r.model)
          .map((r) => ({
            speed: r.v,
            isRidden: game.passenger?.rail === r.model,
            cars: r.model.cars.map((c) => ({ x: c.ve.x, z: c.ve.z, hidden: !!c.ve.hidden })),
          })),
        performance.now(),
      );
    };
    // Für den Strassenverkehr (freeAhead in traffic.js): kommt auf dem Gleis bei (X,Z) gleich ein Zug? Wer schon darauf steht, fährt weg
    railAhead = (ve, X, Z) =>
      near.length > 0 &&
      isTrainComing(
        near.map((r) => ({ direction: r.dir, at: r.s, speed: r.v, isHalting: !!r.halt, rest: r.rest })),
        net.tracks,
        (d, x, z) => CELLS[d].get(cell(x, z)),
        { x: X, z: Z },
        { x: ve.x, z: ve.z, heading: ve.a, halfLength: ve.type.hl },
      );

    // ---------- Mitfahren ----------
    const ride = new TrainRide(service, net.tracks, railGame, {
        say: (text) => parts.vehicles.say(text),
        isBlocked: (x, z) => !!parts.player.hit(x, z),
        isObstacleNear: (x, z, margin) =>
          parts.trees.collisions.some(([u, w, k]) => Math.hypot(u - x, w - z) < k + margin),
        resetLevel: () => parts.decks.levelReset(),
        doorSound,
        placeCamera: ([x, y, z], pitch, yaw) => {
          parts.renderer.C.position.set(x, y, z);
          parts.renderer.C.rotation.set(pitch, yaw, 0, 'YXZ');
        },
        setView: ({ isDeep, isInside }) => {
          tube.visible = isDeep;
          parts.renderer.sky.position.copy(parts.renderer.C.position);
          parts.trees.leafClear.value = isInside || isDeep ? 1 : 16;
          parts.people.hero.group.visible = false;
        },
        lastLook: () => parts.input.lastLook,
        now: () => performance.now(),
        groundAt: (x, z) => game.ground(x, z),
      }),
      bus = {
        board: game.boardBus,
        ask: game.askOff,
        ride: game.rideAlong,
        camera: game.insideCamera,
        second: game.secondRide,
        help: game.busHelp,
        buttons: game.busButtons,
      },
      nearTrain = () => {
        if (game.drive || !document.getElementById('big').hidden) return null;
        let ve = parts.vehicles.nearVehicle();
        return ve?.rail ? ve : null;
      };
    game.boardBus = (ve) => (ve.rail ? ride.board(ve, said) : bus.board(ve));
    game.askOff = () => (game.passenger?.rail ? ride.askOff() : bus.ask());
    game.rideAlong = (dt) => {
      if (!game.passenger?.rail) bus.ride(dt);
    };
    game.secondRide = () => {
      if (game.passenger?.rail) ride.toggleView();
      else if (nearTrain()) game.boardBus(nearTrain());
      else bus.second();
    };
    game.busHelp = () => ride.help(!!nearTrain()) ?? bus.help();
    game.busButtons = (e, f) => {
      bus.buttons(e, f);
      if (!game.passenger && nearTrain()) f.style.display = 'none';
    };
    game.insideCamera = () => {
      const m = game.passenger?.rail;
      if (m) ride.placeView(m, m.run);
      else bus.camera();
    };

    // ---------- Gleis, Fahrleitung und Haltestellen je Kachel ----------
    const world = {
        tileKey: parts.districts.tileKey,
        inRing,
        isInFootprint: parts.terrain.footprint,
        isDistrictSolid: (x, z) => game.districtSolid(x, z),
        addObstacle: (x, z, r) => parts.trees.collisions.push([x, z, r]),
        roadWidth: (kind) => (parts.districtBuild.ROAD_STYLE[kind.replace('_link', '')] || [3])[0],
        lineGap: ([ax, az, bx, bz], x, z) => parts.districtLife.lineGap(ax, az, bx, bz, x, z),
        addStrip: ({ from, to, heights, halfWidth }) =>
          parts.decks.addStrip(from[0], from[1], to[0], to[1], heights[0], heights[1], halfWidth, {
            thick: 0.3,
            name: null,
          }),
      },
      tileAt = (x, z) => (parts.districts.inCore(x, z) ? 'core' : parts.districts.tileKey(x, z)),
      scene = createRailScene(net, content.rail, world, tileAt),
      { pieces, mouths: MOUTHS } = scene,
      materials = createRailMaterials({ grit: parts.districtBuild.withGrit, random: Math.random }),
      { bed, iron, inlay, pane, night } = materials,
      drawer = new PlatformDrawer(net.tracks, materials),
      tiles = new RailTiles(
        scene,
        {
          around: tilesAroundRoadbed(net.tracks, tileAt),
          tileOfPoint: (d, i) => tileAt(LINES[d].x[i], LINES[d].z[i]),
          isOutsideHill: outsideHill(EAST, MOUTHS),
        },
        new TrackBuilder(scene, materials, drawer),
      ),
      heightIn = (t) => (X, Z) => parts.districts.tileHeight(t, X, Z);
    parts.districtBuild.tileHooks.push((t, phase) => {
      if (phase == 0)
        return tiles.prepare(
          t,
          {
            x0: t.x0,
            z0: t.z0,
            size: parts.districts.districts.n,
            step: parts.districts.districts.step,
            ground: t.ground,
          },
          heightIn(t),
        );
      let g = tiles.build(t, heightIn(t));
      if (g) t.group.add(g);
    });
    // Gemaltes Gleis in der Strasse, aus der Ferne sichtbar
    parts.districtBuild.paintHooks.push((t, g, phase) => {
      if (phase == 1) tiles.paint(t, g);
    });
    // Röhre für die Fahrt durch den Ruckhaldetunnel, nur dann sichtbar
    const tube = createTunnelTube(scene);
    parts.renderer.S.add(tube);
    // Die beiden Anschlussstücke am Rand der Altstadt
    {
      let g = tiles.buildCore(game.ground);
      if (g) {
        parts.renderer.S.add(g);
        parts.districts.coreParts.push(g);
      }
    }
    const platforms = scene.platforms;
    // Für Prüfskripte
    railway = {
      PERIOD,
      LINES,
      PLAN,
      STOPS,
      SINGLES,
      START,
      pause,
      runs,
      pool,
      near,
      single,
      twin,
      atTime,
      spot,
      beside,
      get clock() {
        return trains.clock;
      },
      set clock(v) {
        trains.setClock(v);
      },
      LEN,
      MOUTHS,
      platforms,
      materials: { bed, iron, inlay, pane, night },
      get nameSigns() {
        return Object.fromEntries(drawer.signs);
      },
      tube,
      pieceKeys: [...pieces.keys()],
      // For the fingerprint test: puts a train at a place of the track and tells where every part stands
      testPose(d, at) {
        let r = {
            dir: d,
            s: at,
            v: 5,
            halt: null,
            rest: 0,
            ref: 'S21',
            dest: 'Trogen',
            unit: 3,
            colour: '#089690',
            stops: [],
            model: null,
          },
          m = pool[0] || (pool.push(newModel()), pool[0]);
        dress(m, r);
        pose(m, r);
        let out = m.cars.map((c) => [
          c.g.position.toArray(),
          [c.g.rotation.x, c.g.rotation.y, c.g.rotation.z],
          c.g.visible,
          c.ve.x,
          c.ve.z,
          c.ve.a,
          !!c.ve.hidden,
          c.text.visible,
        ]);
        out.push([...m.folds.instanceMatrix.array]);
        undress(m);
        return out;
      },
    };
  }
}
