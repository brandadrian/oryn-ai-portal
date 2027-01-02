// Traffic follows the player out of the old town: a new street net around the player, and vehicles move over to it
import type { Point } from '../../shared/geometry';
import { makeNet, signOf, type DistrictNet, type NetWorld } from './district-net';
import { enterTraffic, releaseTraffic } from './path';
import type { Segment } from './segment';
import type { TrafficVehicle, TrafficWorld } from './traffic-world';

export interface DistrictTrafficWorld {
  net: NetWorld;
  traffic: TrafficWorld;
  /** Lanes of the old town and the ring in which vehicles enter there */
  coreSegs: readonly Segment[];
  coreRing: readonly [number, number];
  /** The player counts as outside; at the edge of the old town both nets are used */
  isLeaving: () => boolean;
  /** So far out that the net of the old town is not needed */
  isFar: () => boolean;
  areTilesLoaded: (x: number, z: number, dist: number) => boolean;
  /** Milliseconds per picture for building the net */
  budget: number;
  now: () => number;
}

/** Read again after enterTraffic, which may give the vehicle a driver */
const isDriving = (vehicle: TrafficVehicle) => !!vehicle.ai;

/** A vehicle waits on the same spot of the new net */
function moveHold(vehicle: TrafficVehicle, seg: Segment, found: Segment | undefined): void {
  const busy = seg.spot?.busy;
  const index = busy ? busy.indexOf(vehicle) : -1;
  if (busy && index >= 0) busy.splice(index, 1);
  found?.spot?.busy.push(vehicle);
}

export class DistrictTraffic {
  net: DistrictNet | null = null;
  private building: Generator<undefined, DistrictNet> | null = null;
  private links: [Segment, Segment][] = [];
  private mode = '';

  constructor(private readonly world: DistrictTrafficWorld) {}

  /** Takes over a new net: who is on the way goes on on the same pieces of the new one */
  useNet(next: DistrictNet): void {
    for (const [seg, segC] of this.links) {
      const step = seg.to.indexOf(segC);
      if (step >= 0) seg.to.splice(step, 1);
    }
    this.links = next.links;
    for (const [segS, seg2] of this.links) segS.to.push(seg2);
    if (this.net) this.moveVehicles(this.net, next);
    this.net = next;
    next.lanes = next.segs.filter((seg) => seg.lane && seg.ok);
  }

  private moveVehicles(old: DistrictNet, next: DistrictNet): void {
    const twin = (seg: Segment) => next.twins.get(signOf(seg));
    for (const seg of old.segs) {
      const found = twin(seg);
      if (found?.lane !== seg.lane) continue;
      seg.to = found.to;
      seg.exit = found.exit;
    }
    const core = new Set(this.world.coreSegs);
    const swap = (seg: Segment) => (core.has(seg) ? seg : twin(seg)) ?? seg;
    for (const vehicle of this.world.traffic.fleet) {
      const { ai } = vehicle;
      if (!ai || ![...ai.path, ...ai.hold].every((seg) => core.has(seg) || twin(seg))) continue;
      ai.path = ai.path.map(swap);
      for (const seg of ai.hold) if (!core.has(seg)) moveHold(vehicle, seg, twin(seg));
      ai.hold = ai.hold.map(swap);
    }
  }

  /** Lanes where vehicles enter: old town, outside or both */
  pickSegs(): void {
    const { traffic, coreSegs, coreRing } = this.world;
    const net = this.net;
    const where = this.whereTrafficGoes();
    const key = where + (where === 'in' || !net ? '' : `${net.x},${net.z}`);
    if (key === this.mode) return;
    this.mode = key;
    traffic.segs.length = 0;
    if (where !== 'out') traffic.segs.push(...coreSegs);
    if (where !== 'in' && net?.lanes) traffic.segs.push(...net.lanes);
    traffic.ring[0] = where === 'in' ? coreRing[0] : 60;
    traffic.ring[1] = where === 'in' ? coreRing[1] : 165;
  }

  private whereTrafficGoes(): 'in' | 'out' | 'both' {
    if (!this.world.isLeaving() || !this.net) return 'in';
    return this.world.isFar() ? 'out' : 'both';
  }

  private build(player: Point): void {
    const { net, areTilesLoaded } = this.world;
    const old = this.net;
    if (
      !this.building &&
      (!old || Math.hypot(player.x - old.x, player.z - old.z) > 70) &&
      areTilesLoaded(player.x, player.z, net.radius)
    )
      this.building = makeNet(player.x, player.z, net);
    if (!this.building) return;
    const end = this.world.now() + this.world.budget;
    let district: IteratorResult<undefined, DistrictNet>;
    do district = this.building.next();
    while (!district.done && this.world.now() < end);
    if (district.done) {
      this.building = null;
      this.useNet(district.value);
    }
  }

  /** Once per picture. `arrived` is more than 0 for a few seconds after a jump; returns true if it is used up. */
  step(arrived: number): boolean {
    const { traffic } = this.world;
    const player = traffic.player;
    if (!this.world.isLeaving()) {
      this.building = null;
      this.pickSegs();
      return false;
    }
    this.build(player);
    this.pickSegs();
    // Right after a jump there is traffic again at once
    const net = this.net;
    const isOpen = arrived > 0 && !!net && Math.hypot(player.x - net.x, player.z - net.z) < 80;
    traffic.fleet.forEach((vehicle, i) => {
      this.keepOrPark(vehicle, i, isOpen);
    });
    return isOpen;
  }

  private keepOrPark(vehicle: TrafficVehicle, i: number, isOpen: boolean): void {
    const { traffic } = this.world;
    const player = traffic.player;
    if (vehicle === player.ride || vehicle === traffic.ownCar() || vehicle.left) return;
    if (vehicle.ai && Math.hypot(vehicle.x - player.x, vehicle.z - player.z) > 340) releaseTraffic(vehicle);
    if (vehicle.ai) return;
    if (isOpen) enterTraffic(vehicle, true, traffic);
    // Vehicles without a place wait far away
    if (!isDriving(vehicle)) {
      vehicle.x = 9e4 + i * 60;
      vehicle.z = 9e4;
    }
  }
}
