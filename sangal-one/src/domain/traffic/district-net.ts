// Street net outside the old town, from the streets of the loaded tiles around the player.
// Works in small steps (a generator), so that no picture stalls. The traffic drives on it like in the old town.
import type { RoadTrafficContent } from '../../content/schemas/road-traffic';
import type { District } from './district-ground';
import { joinOldTown, pruneAll } from './district-links';
import { curveTo, fitting, foesOf, type NetTools } from './district-curves';
import { laneSegments, lanesOfChain, trimDistrictEnds, type DistrictLane } from './district-lanes';
import { heading, turned, type Coordinate, type Segment, type Spot } from './segment';

export type DistrictRules = RoadTrafficContent['districts'];

export interface NetNode {
  x: number;
  z: number;
  id: number;
  e: Edge[];
  /** At the edge of the net, or inside the street net of the old town */
  rim: boolean;
  core: boolean;
}

export interface Edge {
  a: NetNode;
  b: NetNode;
  kind: string;
  one: unknown;
  deck: boolean;
  bus: boolean;
  /** Half width of the road */
  w: number;
}

/** A street from crossing to crossing */
export interface Chain {
  one: unknown;
  deck: boolean;
  lim: number;
  major: boolean;
  w: number;
  from: NetNode;
  to: NetNode;
  edges: Edge[];
  p: Coordinate[];
  len: number;
  busOnly?: boolean;
  round?: boolean;
  short?: boolean;
}

export interface DistrictNet {
  x: number;
  z: number;
  segs: Segment[];
  /** Curves from the lanes of the old town into this net: [lane of the old town, curve] */
  links: [Segment, Segment][];
  twins: Map<string, Segment>;
  lanes?: Segment[];
}

export interface NetWorld extends NetTools {
  rules: DistrictRules;
  /** Radius of the net around its middle */
  radius: number;
  tilesAround: (x: number, z: number, d: number) => string[];
  tileAt: (key: string) => District | undefined;
  isInOldTownNet: (p: Coordinate) => boolean;
  isAtOldTownRim: (x: number, z: number) => boolean;
  /** Lanes of the old town */
  coreSegs: readonly Segment[];
  onBusLine: (x: number, z: number) => boolean;
  /** Height of a bridge deck above the ground, null without one */
  deckHeight: (x: number, z: number) => number;
  roadWidth: (kind: string) => number;
}

interface Nodes {
  list: NetNode[];
  cells: Map<string, NetNode[]>;
  edges: Map<string, Edge>;
}

/** Points of neighbouring tiles that lie on each other become one node */
function nodeAt(nodes: Nodes, x: number, z: number, world: NetWorld): NetNode {
  const i = Math.round(x * 2);
  const j = Math.round(z * 2);
  for (let a = -1; a < 2; a++)
    for (let b = -1; b < 2; b++)
      for (const n of nodes.cells.get(`${i + a},${j + b}`) ?? [])
        if (Math.hypot(n.x - x, n.z - z) < 0.08) return n;
  const n: NetNode = { x, z, id: nodes.list.length, e: [], rim: false, core: world.isInOldTownNet([x, z]) };
  const key = `${i},${j}`;
  nodes.list.push(n);
  if (!nodes.cells.has(key)) nodes.cells.set(key, []);
  nodes.cells.get(key)?.push(n);
  return n;
}

function addEdge(
  nodes: Nodes,
  tile: District,
  road: District['roads'][number],
  i: number,
  centre: Coordinate,
  world: NetWorld,
): void {
  const [, kind, bridge, one, p] = road;
  const at = (k: number) =>
    nodeAt(nodes, tile.cx + (p[k] ?? 0) / 100, tile.cz + (p[k + 1] ?? 0) / 100, world);
  const a = at(i - 2);
  const b = at(i);
  if (a === b || (a.core && b.core)) return;
  const mx = (a.x + b.x) / 2;
  const mz = (a.z + b.z) / 2;
  if (Math.hypot(mx - centre[0], mz - centre[1]) > world.radius) {
    a.rim = b.rim = true;
    return;
  }
  const bus = [0.15, 0.5, 0.85].every((k) => world.onBusLine(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k));
  if (!bus && !(kind in world.rules.limits)) return;
  const deck = !!bridge && world.deckHeight(mx, mz) > 1;
  const key = `${Math.min(a.id, b.id)}-${Math.max(a.id, b.id)}`;
  if (nodes.edges.has(key)) return;
  const edge: Edge = { a, b, kind, one, deck, bus, w: world.roadWidth(kind) / 2 };
  nodes.edges.set(key, edge);
  a.e.push(edge);
  b.e.push(edge);
}

/** A node where a street just goes on, without a crossing */
function passes(n: NetNode): boolean {
  if (n.e.length !== 2 || n.core || n.rim) return false;
  const [p, q] = n.e as [Edge, Edge];
  return p.deck === q.deck && ((!p.one && !q.one) || (!!p.one && !!q.one && (p.a === n) !== (q.a === n)));
}

function followChain(n: NetNode, first: Edge, used: Set<Edge>, rules: DistrictRules): Chain {
  let at = n;
  let e = first;
  const p: Coordinate[] = [[n.x, n.z]];
  const c: Chain = {
    one: e.one,
    deck: e.deck,
    lim: 9,
    major: true,
    w: 9,
    from: n,
    to: n,
    edges: [],
    p,
    len: 0,
  };
  for (;;) {
    used.add(e);
    c.edges.push(e);
    at = e.a === at ? e.b : e.a;
    p.push([at.x, at.z]);
    c.lim = Math.min(c.lim, rules.limits[e.kind] ?? rules.busOnlyLimit);
    if (!(e.kind in rules.limits)) c.busOnly = true;
    c.w = Math.min(c.w, e.w);
    if (!rules.major.includes(e.kind) && !e.bus) c.major = false;
    if (!passes(at) || at === n) break;
    const f = at.e.find((o) => o !== e);
    if (!f || used.has(f)) break;
    e = f;
  }
  c.to = at;
  c.len = p.reduce((s, q, i) => {
    const prev = p[i - 1];
    return prev ? s + Math.hypot(q[0] - prev[0], q[1] - prev[1]) : 0;
  }, 0);
  return c;
}

function findChains(nodes: Nodes, rules: DistrictRules): Chain[] {
  const chains: Chain[] = [];
  const used = new Set<Edge>();
  for (const n of nodes.list)
    if (!passes(n))
      for (const e of n.e) {
        if (used.has(e) || (e.one && e.a !== n)) continue;
        chains.push(followChain(n, e, used, rules));
      }
  return chains;
}

/** Very short pieces belong to the crossing, unless they are part of a roundabout */
function crossingRoots(chains: readonly Chain[]): (n: NetNode) => NetNode {
  const root = new Map<NetNode, NetNode>();
  const find = (node: NetNode) => {
    let n = node;
    while (root.has(n)) n = root.get(n) ?? n;
    return n;
  };
  for (const c of chains) {
    const p = c.p;
    c.round =
      !!c.one &&
      turned(heading(p[0] ?? [0, 0], p[1] ?? [0, 0]), heading(p.at(-2) ?? [0, 0], p.at(-1) ?? [0, 0])) > 0.35;
    c.short = c.len < (c.round ? 6 : 13);
    if (!c.short) continue;
    const a = find(c.from);
    const b = find(c.to);
    if (a !== b) {
      root.set(a, b);
      b.rim ||= a.rim;
      b.core ||= a.core;
    }
  }
  return find;
}

function connectCrossings(
  cross: Map<NetNode, [DistrictLane, number][]>,
  edges: Map<string, Edge>,
  out: Segment[],
  world: NetWorld,
) {
  return function* () {
    for (const [node, ends] of cross) {
      const spot: Spot = { busy: [], list: [] };
      const near = [...edges.values()].filter(
        (e) => world.lineGap(e.a.x, e.a.z, e.b.x, e.b.z, node.x, node.z) < 32,
      );
      const onRoad = (q: Coordinate) =>
        near.some((e) => world.lineGap(e.a.x, e.a.z, e.b.x, e.b.z, q[0], q[1]) < e.w + 0.9);
      for (const [l, w] of ends)
        if (w)
          for (const [o, u] of ends)
            if (!u && o.c !== l.c && l.last && o.first)
              curveTo(l.last, o.first, { spot, major: l.c.major && o.c.major, onRoad, out }, world);
      foesOf(spot);
      yield;
    }
  };
}

/** Builds the net around (cx, cz) in steps; the value at the end is the net. */
export function* makeNet(cx: number, cz: number, world: NetWorld): Generator<undefined, DistrictNet> {
  const nodes: Nodes = { list: [], cells: new Map(), edges: new Map() };
  for (const key of world.tilesAround(cx, cz, world.radius)) {
    const tile = world.tileAt(key);
    if (!tile?.ground) continue;
    for (const road of tile.roads) {
      if (!(road[1] in world.rules.limits) && road[1] !== 'living_street') continue;
      for (let i = 2; i < road[4].length; i += 2) addEdge(nodes, tile, road, i, [cx, cz], world);
    }
    yield;
  }
  const chains = findChains(nodes, world.rules);
  yield;
  const find = crossingRoots(chains);
  const lanes: DistrictLane[] = [];
  const cross = new Map<NetNode, [DistrictLane, number][]>();
  const join = (n: NetNode, e: [DistrictLane, number]) => {
    const root = find(n);
    if (!cross.has(root)) cross.set(root, []);
    cross.get(root)?.push(e);
  };
  for (const c of chains) {
    if (c.short) continue;
    for (const l of lanesOfChain(c, world)) {
      lanes.push(l);
      join(l.from, [l, 0]);
      join(l.to, [l, 1]);
    }
    yield;
  }
  yield* trimDistrictEnds(cross, find);
  const out: Segment[] = [];
  for (const l of lanes) {
    laneSegments(l, find, out, world);
    yield;
  }
  yield;
  yield* connectCrossings(cross, nodes.edges, out, world)();
  const links = joinOldTown(lanes, find, out, world);
  yield* pruneAll(out);
  return { x: cx, z: cz, segs: out, links, twins: new Map(out.map((s) => [signOf(s), s])) };
}

/** Ends of a segment, rounded: the same piece of road in the next net has the same sign */
export const signOf = (s: Segment): string =>
  [s.x[0] ?? 0, s.z[0] ?? 0, s.x[s.n - 1] ?? 0, s.z[s.n - 1] ?? 0].map((v) => v.toFixed(1)).join();

export { fitting };
