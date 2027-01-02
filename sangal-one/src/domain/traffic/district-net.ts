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
  tilesAround: (x: number, z: number, dist: number) => string[];
  tileAt: (key: string) => District | undefined;
  isInOldTownNet: (point: Coordinate) => boolean;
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
  for (let angle = -1; angle < 2; angle++)
    for (let other = -1; other < 2; other++)
      for (const count of nodes.cells.get(`${i + angle},${j + other}`) ?? [])
        if (Math.hypot(count.x - x, count.z - z) < 0.08) return count;
  const countN: NetNode = {
    x,
    z,
    id: nodes.list.length,
    e: [],
    rim: false,
    core: world.isInOldTownNet([x, z]),
  };
  const key = `${i},${j}`;
  nodes.list.push(countN);
  if (!nodes.cells.has(key)) nodes.cells.set(key, []);
  nodes.cells.get(key)?.push(countN);
  return countN;
}

interface NetBuild {
  nodes: Nodes;
  world: NetWorld;
  /** Middle of the net */
  centre: Coordinate;
}

/** Edge between the points i - 2 and i of a road */
function addEdge(
  { nodes, world, centre }: NetBuild,
  tile: District,
  road: District['roads'][number],
  i: number,
): void {
  const [, kind, bridge, one, point] = road;
  const at = (step: number) =>
    nodeAt(nodes, tile.cx + (point[step] ?? 0) / 100, tile.cz + (point[step + 1] ?? 0) / 100, world);
  const start = at(i - 2);
  const end = at(i);
  if (start === end || (start.core && end.core)) return;
  const mx = (start.x + end.x) / 2;
  const mz = (start.z + end.z) / 2;
  if (Math.hypot(mx - centre[0], mz - centre[1]) > world.radius) {
    start.rim = end.rim = true;
    return;
  }
  const bus = [0.15, 0.5, 0.85].every((step) =>
    world.onBusLine(start.x + (end.x - start.x) * step, start.z + (end.z - start.z) * step),
  );
  if (!bus && !(kind in world.rules.limits)) return;
  const deck = !!bridge && world.deckHeight(mx, mz) > 1;
  const key = `${Math.min(start.id, end.id)}-${Math.max(start.id, end.id)}`;
  if (nodes.edges.has(key)) return;
  const edge: Edge = { a: start, b: end, kind, one, deck, bus, w: world.roadWidth(kind) / 2 };
  nodes.edges.set(key, edge);
  start.e.push(edge);
  end.e.push(edge);
}

/** A node where a street just goes on, without a crossing */
function passes(count: NetNode): boolean {
  if (count.e.length !== 2 || count.core || count.rim) return false;
  const [point, next] = count.e as [Edge, Edge];
  return (
    point.deck === next.deck &&
    ((!point.one && !next.one) || (!!point.one && !!next.one && (point.a === count) !== (next.a === count)))
  );
}

function followChain(count: NetNode, first: Edge, used: Set<Edge>, rules: DistrictRules): Chain {
  let at = count;
  let entry = first;
  const point: Coordinate[] = [[count.x, count.z]];
  const cell: Chain = {
    one: entry.one,
    deck: entry.deck,
    lim: 9,
    major: true,
    w: 9,
    from: count,
    to: count,
    edges: [],
    p: point,
    len: 0,
  };
  for (;;) {
    used.add(entry);
    cell.edges.push(entry);
    at = entry.a === at ? entry.b : entry.a;
    point.push([at.x, at.z]);
    cell.lim = Math.min(cell.lim, rules.limits[entry.kind] ?? rules.busOnlyLimit);
    if (!(entry.kind in rules.limits)) cell.busOnly = true;
    cell.w = Math.min(cell.w, entry.w);
    if (!rules.major.includes(entry.kind) && !entry.bus) cell.major = false;
    if (!passes(at) || at === count) break;
    const share = at.e.find((obj) => obj !== entry);
    if (!share || used.has(share)) break;
    entry = share;
  }
  cell.to = at;
  cell.len = point.reduce((side, next, i) => {
    const prev = point[i - 1];
    return prev ? side + Math.hypot(next[0] - prev[0], next[1] - prev[1]) : 0;
  }, 0);
  return cell;
}

function findChains(nodes: Nodes, rules: DistrictRules): Chain[] {
  const chains: Chain[] = [];
  const used = new Set<Edge>();
  for (const count of nodes.list)
    if (!passes(count))
      for (const entry of count.e) {
        if (used.has(entry) || (entry.one && entry.a !== count)) continue;
        chains.push(followChain(count, entry, used, rules));
      }
  return chains;
}

/** Very short pieces belong to the crossing, unless they are part of a roundabout */
function crossingRoots(chains: readonly Chain[]): (count: NetNode) => NetNode {
  const root = new Map<NetNode, NetNode>();
  const find = (node: NetNode) => {
    let count = node;
    while (root.has(count)) count = root.get(count) ?? count;
    return count;
  };
  for (const cell of chains) {
    const point = cell.p;
    cell.round =
      !!cell.one &&
      turned(
        heading(point[0] ?? [0, 0], point[1] ?? [0, 0]),
        heading(point.at(-2) ?? [0, 0], point.at(-1) ?? [0, 0]),
      ) > 0.35;
    cell.short = cell.len < (cell.round ? 6 : 13);
    if (!cell.short) continue;
    const angle = find(cell.from);
    const other = find(cell.to);
    if (angle !== other) {
      root.set(angle, other);
      other.rim ||= angle.rim;
      other.core ||= angle.core;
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
        (entry) => world.lineGap([entry.a.x, entry.a.z, entry.b.x, entry.b.z], node.x, node.z) < 32,
      );
      const onRoad = (next: Coordinate) =>
        near.some(
          (entry) =>
            world.lineGap([entry.a.x, entry.a.z, entry.b.x, entry.b.z], next[0], next[1]) < entry.w + 0.9,
        );
      for (const [district, width] of ends)
        if (width)
          for (const [districtO, across] of ends)
            if (!across && districtO.c !== district.c && district.last && districtO.first)
              curveTo(
                district.last,
                districtO.first,
                { spot, major: district.c.major && districtO.c.major, onRoad, out },
                world,
              );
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
      for (let i = 2; i < road[4].length; i += 2) addEdge({ nodes, world, centre: [cx, cz] }, tile, road, i);
    }
    yield;
  }
  const chains = findChains(nodes, world.rules);
  yield;
  const find = crossingRoots(chains);
  const lanes: DistrictLane[] = [];
  const cross = new Map<NetNode, [DistrictLane, number][]>();
  const join = (count: NetNode, district: [DistrictLane, number]) => {
    const root = find(count);
    if (!cross.has(root)) cross.set(root, []);
    cross.get(root)?.push(district);
  };
  for (const cell of chains) {
    if (cell.short) continue;
    for (const districtL of lanesOfChain(cell, world)) {
      lanes.push(districtL);
      join(districtL.from, [districtL, 0]);
      join(districtL.to, [districtL, 1]);
    }
    yield;
  }
  yield* trimDistrictEnds(cross, find);
  const out: Segment[] = [];
  for (const district2 of lanes) {
    laneSegments(district2, find, out, world);
    yield;
  }
  yield;
  yield* connectCrossings(cross, nodes.edges, out, world)();
  const links = joinOldTown(lanes, find, out, world);
  yield* pruneAll(out);
  return { x: cx, z: cz, segs: out, links, twins: new Map(out.map((seg) => [signOf(seg), seg])) };
}

/** Ends of a segment, rounded: the same piece of road in the next net has the same sign */
export const signOf = (seg: Segment): string =>
  [seg.x[0] ?? 0, seg.z[0] ?? 0, seg.x[seg.n - 1] ?? 0, seg.z[seg.n - 1] ?? 0]
    .map((speed) => speed.toFixed(1))
    .join();

export { fitting };
