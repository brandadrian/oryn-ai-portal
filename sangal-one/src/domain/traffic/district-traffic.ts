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
  areTilesLoaded: (x: number, z: number, d: number) => boolean;
  /** Milliseconds per picture for building the net */
  budget: number;
  now: () => number;
}

export class DistrictTraffic {
  net: DistrictNet | null = null;
  private building: Generator<undefined, DistrictNet> | null = null;
  private links: [Segment, Segment][] = [];
  private mode = '';

  constructor(private readonly world: DistrictTrafficWorld) {}

  /** Takes over a new net: who is on the way goes on on the same pieces of the new one */
  useNet(next: DistrictNet): void {
    for (const [s, c] of this.links) {
      const k = s.to.indexOf(c);
      if (k >= 0) s.to.splice(k, 1);
    }
    this.links = next.links;
    for (const [s, c] of this.links) s.to.push(c);
    if (this.net) this.moveVehicles(this.net, next);
    this.net = next;
    next.lanes = next.segs.filter((s) => s.lane && s.ok);
  }

  private moveVehicles(old: DistrictNet, next: DistrictNet): void {
    const twin = (s: Segment) => next.twins.get(signOf(s));
    for (const s of old.segs) {
      const t = twin(s);
      if (t && t.lane === s.lane) {
        s.to = t.to;
        s.exit = t.exit;
      }
    }
    const core = new Set(this.world.coreSegs);
    const swap = (s: Segment) => (core.has(s) ? s : (twin(s) as Segment));
    for (const ve of this.world.traffic.fleet) {
      const ai = ve.ai;
      if (!ai || ![...ai.path, ...ai.hold].every((s) => core.has(s) || twin(s))) continue;
      ai.path = ai.path.map(swap);
      for (const s of ai.hold)
        if (!core.has(s)) {
          const k = s.spot?.busy.indexOf(ve) ?? -1;
          if (k >= 0) s.spot?.busy.splice(k, 1);
          twin(s)?.spot?.busy.push(ve);
        }
      ai.hold = ai.hold.map(swap);
    }
  }

  /** Lanes where vehicles enter: old town, outside or both */
  pickSegs(): void {
    const { traffic, coreSegs, coreRing } = this.world;
    const net = this.net;
    const m = !this.world.isLeaving() || !net ? 'in' : this.world.isFar() ? 'out' : 'both';
    const key = m + (m === 'in' || !net ? '' : `${net.x},${net.z}`);
    if (key === this.mode) return;
    this.mode = key;
    traffic.segs.length = 0;
    if (m !== 'out') traffic.segs.push(...coreSegs);
    if (m !== 'in' && net?.lanes) traffic.segs.push(...net.lanes);
    traffic.ring[0] = m === 'in' ? coreRing[0] : 60;
    traffic.ring[1] = m === 'in' ? coreRing[1] : 165;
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
    let r: IteratorResult<undefined, DistrictNet>;
    do r = this.building.next();
    while (!r.done && this.world.now() < end);
    if (r.done) {
      this.building = null;
      this.useNet(r.value);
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
    traffic.fleet.forEach((ve, i) => {
      this.keepOrPark(ve, i, isOpen);
    });
    return isOpen;
  }

  private keepOrPark(ve: TrafficVehicle, i: number, isOpen: boolean): void {
    const { traffic } = this.world;
    const player = traffic.player;
    if (ve === player.ride || ve === traffic.ownCar() || ve.left) return;
    if (ve.ai && Math.hypot(ve.x - player.x, ve.z - player.z) > 340) releaseTraffic(ve);
    if (ve.ai) return;
    if (isOpen) enterTraffic(ve, true, traffic);
    if (!ve.ai) {
      ve.x = 9e4 + i * 60;
      ve.z = 9e4;
    }
  }
}
