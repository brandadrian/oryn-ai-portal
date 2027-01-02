import { ClampToEdgeWrapping, Group, type MeshStandardMaterial } from 'three';
import type { BridgeContent } from '../../../content/schemas/bridges';
import {
  addArchToLevels,
  addPiecesToLevels,
  addPiersToLevels,
  archEndsOf,
  GreatArch,
  isArched,
  middleOf,
  piecesOf,
  piersOf,
  type Pier,
} from '../../../domain/city/bridge';
import type { LevelMap } from '../../../domain/levels/level-map';
import type { Point } from '../../../shared/geometry';
import { paintTexture } from '../../rendering/canvas-texture';
import { createSurface } from '../../rendering/materials';
import { drawGreatArch, drawStoneArch, drawTruss } from './bridge-arches';
import { drawDeckPiece } from './bridge-deck';
import { BridgeFaces, createBridgeMaterial, type BridgeMaterials } from './bridge-faces';
import { drawPier } from './bridge-piers';

const STEEL_COLOR = '#5b6468';

type Draw = (faces: BridgeFaces) => void;
/** Says to which tile a part belongs, by its middle */
type Share = (at: Point, draw: Draw) => void;

function createFenceMaterial(): MeshStandardMaterial {
  const picture = paintTexture(128, 64, (context, fill) => {
    context.clearRect(0, 0, 128, 64);
    fill(0, 0, 128, 7, STEEL_COLOR);
    fill(0, 52, 128, 5, STEEL_COLOR);
    for (let i = 0; i < 8; i++) fill(i * 16 + 6, 4, i % 8 ? 3 : 7, 60, STEEL_COLOR);
  });
  picture.wrapT = ClampToEdgeWrapping;
  const material = createSurface(picture);
  material.alphaTest = 0.4;
  return material;
}

/** `addGrit` makes the ways rough, like the ground of the districts. */
export const createBridgeMaterials = (
  addGrit: (material: MeshStandardMaterial) => MeshStandardMaterial,
): BridgeMaterials => ({
  body: createBridgeMaterial(),
  fence: createFenceMaterial(),
  top: addGrit(createBridgeMaterial()),
});

type Piers = [Pier, ...Pier[]];
const hasPiers = (piers: Pier[]): piers is Piers => piers.length > 0;

function shareArches(bridge: BridgeContent, piers: Piers, share: Share): void {
  const row = archEndsOf(bridge, piers);
  for (const [i, to] of row.slice(1).entries()) {
    const from = row[i] ?? to;
    share(middleOf(to, from), (faces) => {
      drawStoneArch(faces, bridge.reach, [from, to], i > 0);
    });
  }
}

function sharePiers(bridge: BridgeContent, standing: Piers, levels: LevelMap, share: Share): void {
  const { style, reach } = bridge;
  let piers: Pier[] = standing;
  if (style === 'arch') {
    const arch = new GreatArch(standing);
    piers = standing.map((pier) => arch.carry(pier));
    share(arch.middle, (faces) => {
      drawGreatArch(faces, bridge, arch);
    });
    addArchToLevels(levels, bridge, arch);
  }
  addPiersToLevels(levels, bridge, piers);
  if (isArched(style)) {
    shareArches(bridge, standing, share);
    return;
  }
  for (const pier of piers)
    share(pier, (faces) => {
      drawPier(faces, bridge, pier);
    });
  const [, , from, to] = piers;
  if (style === 'truss' && from && to)
    share(middleOf(from, to), (faces) => {
      drawTruss(faces, reach, from, to);
    });
}

function shareBridge(bridge: BridgeContent, levels: LevelMap, share: Share): void {
  const pieces = piecesOf(bridge.line);
  addPiecesToLevels(levels, bridge, pieces);
  for (const [index, piece] of pieces.entries()) {
    const [[fromX, fromZ], [toX, toZ]] = [piece.start, piece.end];
    share(middleOf({ x: fromX, z: fromZ }, { x: toX, z: toZ }), (faces) => {
      drawDeckPiece(faces, bridge, piece, index);
    });
  }
  const piers = piersOf(bridge);
  if (hasPiers(piers)) sharePiers(bridge, piers, levels, share);
}

/**
 * Makes all bridges passable at once. They are drawn tile by tile: `onTile` gets every tile with a part of
 * a bridge and what draws it into the group of the tile.
 */
export function prepareBridges(
  bridges: readonly BridgeContent[],
  levels: LevelMap,
  materials: BridgeMaterials,
  keyAt: (x: number, z: number) => string,
  onTile: (key: string, draw: (group: Group) => void) => void,
): void {
  const shares = new Map<string, Draw[]>();
  const share: Share = ({ x, z }, draw) => {
    const key = keyAt(x, z);
    const known = shares.get(key);
    if (known) {
      known.push(draw);
      return;
    }
    const draws = [draw];
    shares.set(key, draws);
    onTile(key, (group) => {
      const faces = new BridgeFaces();
      for (const drawPart of draws) drawPart(faces);
      faces.addTo(group, materials);
    });
  };
  for (const bridge of bridges) shareBridge(bridge, levels, share);
}
