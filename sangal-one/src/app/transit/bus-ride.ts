import { easeLook } from './ease-look';
import type { BusesContent } from '../../content/schemas/buses';
import { describeRide } from '../../domain/transit/bus-riding';
import { exitSpots } from '../../domain/transit/bus-riding';
import type { BusLineBox } from '../../ui/transit/bus-line-box';
import type { BusLines } from './bus-lines';
import type { BusCar, BusPlayer, LineState } from './bus-types';

/** A button of the screen as far as the bus texts care */
export interface ButtonLike {
  style: { display: string };
  textContent: string | null;
}

/** What riding a bus needs of the game */
export interface RideWorld {
  player: BusPlayer;
  say: (text: string) => void;
  chime: () => void;
  driveTraffic: (bus: BusCar, seconds: number) => void;
  /** Puts the player on the ground at one of the places next to the bus; false if there is no room */
  stepOut: (spots: [number, number][]) => boolean;
  /** Takes the wheel of the bus next to the player */
  takeWheel: () => void;
  /** The vehicle next to the player, if any */
  nearVehicle: () => (BusCar & { type: { bit?: number } }) | null;
  isMapOpen: () => boolean;
  lastLook: () => number;
  now: () => number;
  /** Puts the camera into the bus: place in the bus, pitch before the tilt of the bus, yaw */
  placeCamera: (bus: BusCar, inside: readonly [number, number, number], pitch: number, yaw: number) => void;
  /** Camera follow-up: sky, leaves and hero for the view from inside */
  setInsideView: () => void;
  markRiding: (isRiding: boolean) => void;
  turnBack: (bus: BusCar) => boolean;
}

const LOOK_LIMIT = 1.5;
const CALM_AFTER_LOOK = 1500;
const TURN_WAIT = 3;
const END_ROOM = 4;
const TURN_SPEED = 0.3;
const SKIP_AFTER_NO_ROOM = 14;
const EYE = [0.25, 2.12] as const;
const EYE_BEHIND_FRONT = 0.12;
const TICK_MS = 250;

/** Getting on and off a bus, the view from inside and the small display */
export class BusRide {
  readonly #world: RideWorld;
  readonly #lines: BusLines;
  readonly #texts: BusesContent['texts'];
  readonly #box: BusLineBox;
  readonly #said: (text: string, line: LineState) => string;

  constructor(
    world: RideWorld,
    lines: BusLines,
    texts: BusesContent['texts'],
    box: BusLineBox,
    said: (text: string, line: LineState) => string,
  ) {
    this.#world = world;
    this.#lines = lines;
    this.#texts = texts;
    this.#box = box;
    this.#said = said;
  }

  board(bus: BusCar): void {
    const { player } = this.#world;
    player.passenger = player.ride = bus;
    Object.assign(player, {
      drive: true,
      busInside: false,
      x: bus.x,
      z: bus.z,
      a: bus.a,
      v: bus.v,
      slide: 0,
      steerNow: 0,
      pitch: -0.24,
      carLook: 0,
    });
    Object.assign(bus, { left: 0, edge: 0, off: false, skip: 0 });
    if (bus.line) bus.line.wait = Math.max(bus.line.wait, 1.5);
    this.#world.say(
      bus.line ? this.#said(this.#texts.ride, bus.line) : this.#texts.rideIn.replace('{name}', bus.type.name),
    );
    this.#world.chime();
  }

  /** The key to get off: at once if the bus stands, else at the next stop */
  askOff(): void {
    const bus = this.#world.player.passenger;
    if (!bus) return;
    if (Math.abs(bus.v) < 0.3) this.getOff();
    else {
      bus.off = true;
      this.#world.say(this.#texts.stops);
    }
  }

  /** Getting off through the front or middle door on the right, else where there is room */
  getOff(): void {
    const { player } = this.#world;
    const bus = player.passenger;
    if (!bus) return;
    const { hl, hw } = bus.type;
    player.passenger = player.ride = null;
    player.drive = false;
    const isOut = this.#world.stepOut(exitSpots(hl, hw));
    bus.off = false;
    // No free ground: try again a little further on
    if (!isOut) {
      player.passenger = player.ride = bus;
      player.drive = true;
      bus.off = true;
      bus.skip = SKIP_AFTER_NO_ROOM;
      this.#world.say(this.#texts.noRoom);
      return;
    }
    if (bus.line) bus.line.wait = Math.max(bus.line.wait, 3);
    Object.assign(player, { slide: 0, steerNow: 0, v: 0, pitch: 0, busInside: false, keys: {} });
    this.#world.say(this.#texts.left);
    this.#world.chime();
  }

  /** The bus drives on with the player in it; at the edge of the network it turns round */
  rideAlong(seconds: number): void {
    const { player } = this.#world;
    const bus = player.passenger;
    if (!bus || !seconds) return;
    if (!bus.ai) {
      player.passenger = null;
      return;
    }
    this.#world.driveTraffic(bus, seconds);
    this.#checkEdge(bus, seconds);
    Object.assign(player, { x: bus.x, z: bus.z, a: bus.a, v: bus.v });
    if ((bus.skip ?? 0) > 0) bus.skip = (bus.skip ?? 0) - Math.abs(bus.v) * seconds;
    else if (bus.off && bus.v < 0.05) this.getOff();
  }

  /** Metres of road the bus still has before the end of its path */
  #roadLeft(bus: BusCar): number {
    let left = -(bus.ai?.s ?? 0);
    for (const piece of bus.ai?.path ?? []) left += piece.len;
    return left;
  }

  #checkEdge(bus: BusCar, seconds: number): void {
    const end = bus.ai?.path.at(-1);
    if (end?.exit && this.#roadLeft(bus) < bus.type.hl + END_ROOM && bus.v < TURN_SPEED) {
      bus.edge = (bus.edge ?? 0) + seconds;
      if (bus.edge > TURN_WAIT && this.#world.turnBack(bus)) bus.edge = 0;
    } else bus.edge = 0;
  }

  /** The camera at the windscreen of the bus the player rides */
  insideCamera(dt: number): void {
    const { player } = this.#world;
    const bus = player.ride as BusCar;
    player.carLook = Math.max(-LOOK_LIMIT, Math.min(LOOK_LIMIT, player.carLook));
    const calm = this.#world.now() - this.#world.lastLook() > CALM_AFTER_LOOK;
    if (Math.abs(player.v) > 1 && calm) player.carLook = easeLook(player.carLook, dt);
    const pitch = Math.max(-0.7, Math.min(0.5, player.pitch + 0.16));
    this.#world.placeCamera(
      bus,
      [EYE[0], EYE[1], -bus.type.hl - EYE_BEHIND_FRONT],
      pitch,
      -(player.a + player.carLook),
    );
    this.#world.setInsideView();
    player.camDistance = 0;
    player.camHeading = player.a;
  }

  #nearBus(): BusCar | null {
    const { player } = this.#world;
    if (player.drive || this.#world.isMapOpen()) return null;
    const bus = this.#world.nearVehicle();
    return bus?.type.bit === 4 && bus.ai ? bus : null;
  }

  /** F: next to a bus take the wheel, as a passenger change the view */
  secondRide(): void {
    const { player } = this.#world;
    if (player.passenger) {
      player.busInside = !player.busInside;
      player.pitch = player.busInside ? -0.1 : -0.24;
      player.carLook = 0;
    } else if (this.#nearBus()) this.#world.takeWheel();
  }

  help(): string {
    const { player } = this.#world;
    if (player.passenger)
      return this.#texts.helpRiding.replace(
        '{view}',
        player.busInside ? this.#texts.helpOutside : this.#texts.helpFront,
      );
    return this.#nearBus() ? this.#texts.helpNear : '';
  }

  buttons(first: ButtonLike, second: ButtonLike): void {
    const { player } = this.#world;
    const near = this.#nearBus();
    second.style.display = player.passenger || near ? 'block' : 'none';
    if (player.passenger) second.textContent = this.#texts.buttonLook;
    else if (near) {
      first.textContent = this.#texts.buttonRide;
      second.textContent = this.#texts.buttonDrive;
    }
  }

  /** The small display: as a passenger and next to a bus */
  updateDisplay(): void {
    const { player } = this.#world;
    const bus = player.passenger ?? this.#nearBus();
    this.#world.markRiding(!!player.passenger);
    this.#box.setHidden(!bus || this.#world.isMapOpen());
    if (!bus || this.#box.isHidden) return;
    const line = bus.line;
    const text = describeRide(
      line
        ? {
            line: line.L,
            ref: line.ref,
            destination: line.dest,
            wait: line.wait,
            served: line.served,
            astray: line.astray,
          }
        : null,
      { name: bus.type.name, asksToGetOff: !!bus.off, nextStop: this.#lines.nextStop(bus) ?? undefined },
      this.#texts,
    );
    this.#box.show(text.tag, text.goal, text.next, line?.L.colour);
  }

  /** How often the display is updated */
  static readonly TICK_MS = TICK_MS;
}
