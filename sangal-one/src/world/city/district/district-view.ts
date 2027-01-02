// Draws the tiles of the districts. Far away only painted ground, houses and simple trees, nearby with all details
import { Group, InstancedMesh, MeshStandardMaterial, Texture, type Material, type Object3D } from 'three';
import { partsOnGround } from '../../../domain/city/ground-lines';
import type { DistrictMap } from '../../../domain/city/district-map';
import type { CityTile, TilePlace } from '../../../domain/city/tile';
import type { LevelMap } from '../../../domain/levels/level-map';
import type { Point } from '../../../shared/geometry';
import { addMesh, isMesh } from '../../rendering/meshes';
import type { DistrictMaterials, TreeBodies } from './district-materials';
import { cutOpenings } from './ground-material';
import { paintGroundPicture, type GroundWays, type PaintHook } from './ground-picture';
import { drawQuarter, type HouseDetailTools } from './house-details';
import { addHouseShells } from './house-shells';
import { createTileGround } from './tile-ground';
import { plantTileTrees } from './tile-trees';
import type { Quarter, TileView } from './tile-view';
import type { CityBatch } from '../../building-kit/city-batch';

/** Phase 0 runs before anything is drawn, phase 1 after everything is */
export type TileHook = (tile: TileView, phase: 0 | 1) => void;
/** Draws something by hand into the group of a tile */
export type Landmark = (tile: TileView, group: Group, batch: CityBatch) => void;

/** What places add to the districts. They may do it at any time before a tile is drawn. */
export class DistrictAdditions {
  readonly paint: PaintHook<TileView>[] = [];
  readonly tile: TileHook[] = [];
  /** By the key of the tile */
  readonly landmarks = new Map<string, Landmark[]>();

  addLandmark(key: string, draw: Landmark): void {
    const known = this.landmarks.get(key);
    if (known) known.push(draw);
    else this.landmarks.set(key, [draw]);
  }
}

export interface DistrictTools extends HouseDetailTools {
  scene: Object3D;
  districts: DistrictMap<TileView>;
  levels: LevelMap;
  additions: DistrictAdditions;
  materials: DistrictMaterials;
  trees: TreeBodies;
  leaves: Material;
  addGrit: (material: MeshStandardMaterial) => MeshStandardMaterial;
  /** Height of the topmost bridge above the ground */
  heightAboveGround: (x: number, z: number) => number;
  /** Collects what is drawn and returns it as one group */
  collect: (name: string, draw: (group: Group, batch: CityBatch) => void) => Group;
}

/** Distances in metres */
export interface DetailRange {
  /** Trees with leaves up to here */
  tree: number;
  /** Houses get their details nearer than this, and lose them further away than `rough` */
  fine: number;
  rough: number;
}

interface Moment {
  player: Point;
  now: number;
  range: DetailRange;
  /** Width of the picture of the ground nearby */
  groundPx: number;
}

const COARSE_PX = 256;
const GROUND_M = { fine: 30, coarse: 90 };
/** One tile at a time, so that no picture takes long */
const PAUSE_MS = 60;

export class DistrictView {
  readonly #tools: DistrictTools;
  readonly #ways: GroundWays;
  #busyUntil = 0;

  constructor(tools: DistrictTools) {
    this.#tools = tools;
    const cut = (tile: TilePlace, line: readonly number[]) =>
      partsOnGround(line, tile, tools.heightAboveGround);
    this.#ways = {
      roadsOf: (tile) =>
        tile.roads.flatMap((road) =>
          road[2]
            ? cut(tile, road[4]).map((line) => [road[0], road[1], road[2], road[3], line] as const)
            : [road],
        ),
      railsOf: (tile) => tile.rails.flatMap(([isBridge, line]) => (isBridge ? cut(tile, line) : [line])),
    };
  }

  paintGround(tile: TileView, size: number) {
    const { districts, additions } = this.#tools;
    return paintGroundPicture(tile, size, districts.tile, this.#ways, additions.paint);
  }

  plantTrees(tile: TileView): void {
    const { districts, trees, leaves } = this.#tools;
    plantTileTrees(tile, districts, trees, leaves);
  }

  build(content: CityTile): void {
    const { scene, districts, additions, materials, lookOf, collect } = this.#tools;
    const tile = content as TileView;
    tile.group = new Group();
    tile.group.matrixAutoUpdate = false;
    scene.add(tile.group);
    for (const hook of additions.tile) hook(tile, 0);
    this.#addGround(tile);
    addHouseShells(tile, districts.tile, materials, lookOf);
    this.plantTrees(tile);
    for (const draw of additions.landmarks.get(tile.key) ?? [])
      tile.group.add(
        collect(`${tile.key}/hand`, (group, batch) => {
          draw(tile, group, batch);
        }),
      );
    for (const hook of additions.tile) hook(tile, 1);
  }

  #addGround(tile: TileView): void {
    const { districts, levels, addGrit } = this.#tools;
    const geometry = createTileGround(tile, districts);
    tile.coarse = this.paintGround(tile, COARSE_PX);
    const material = addGrit(new MeshStandardMaterial({ map: tile.coarse, roughness: 0.95 }));
    tile.groundMat = cutOpenings(material, levels.holes, tile);
    tile.floor = addMesh(tile.group, geometry, tile.groundMat);
    tile.floor.castShadow = false;
  }

  buildQuarter(tile: TileView, index: number): void {
    const quarter = tile.quarters[index];
    if (!quarter) return;
    quarter.kit = this.#tools.collect(`${tile.key}/${index}`, (_group, batch) => {
      drawQuarter(batch, tile, index, this.#tools);
    });
    tile.group.add(quarter.kit);
    if (quarter.walls) quarter.walls.material = this.#tools.materials.nearWall;
  }

  /** Shows more or less of a tile. Returns whether houses were added, then the shadows have to be drawn again. */
  detail(tile: TileView, distance: number, moment: Moment): boolean {
    const { range, now } = moment;
    this.#detailGround(tile, distance, moment);
    if (tile.leaves) {
      const isNear = distance < range.tree;
      tile.leaves.near.visible = tile.leaves.stem.visible = isNear;
      tile.leaves.far.visible = !isNear;
    }
    let hasNewHouses = false;
    for (const [index, quarter] of tile.quarters.entries()) {
      const away = distanceToQuarter(quarter, moment.player, this.#tools.districts.tile / 4);
      const isWanted = away < range.fine && !quarter.kit && now > this.#busyUntil;
      if (isWanted && tile.houses.some(({ q }) => q === index)) {
        this.buildQuarter(tile, index);
        this.#busyUntil = now + PAUSE_MS;
        hasNewHouses = true;
      } else if (away > range.rough) this.#dropQuarter(quarter);
    }
    return hasNewHouses;
  }

  #detailGround(tile: TileView, distance: number, { now, groundPx }: Moment): void {
    if (distance < GROUND_M.fine && !tile.fine && now > this.#busyUntil) {
      tile.fine = this.paintGround(tile, groundPx);
      tile.groundMat.map = tile.fine;
      this.#busyUntil = now + PAUSE_MS;
    } else if (distance > GROUND_M.coarse && tile.fine) {
      tile.groundMat.map = tile.coarse;
      tile.fine.dispose();
      tile.fine = null;
    }
  }

  #dropQuarter(quarter: Quarter): void {
    if (!quarter.kit) return;
    disposeBodies(quarter.kit);
    quarter.kit.removeFromParent();
    quarter.kit = null;
    if (quarter.walls) quarter.walls.material = this.#tools.materials.farWall;
  }

  drop(tile: TileView): void {
    for (const quarter of tile.quarters) this.#dropQuarter(quarter);
    disposeBodies(tile.group);
    tile.coarse.dispose();
    tile.fine?.dispose();
    tile.groundMat.dispose();
    tile.group.removeFromParent();
  }
}

const distanceToQuarter = ({ cx, cz }: Quarter, { x, z }: Point, half: number): number =>
  Math.hypot(Math.max(0, Math.abs(x - cx) - half), Math.max(0, Math.abs(z - cz) - half));

/** Frees the memory of everything that was made for this group alone. */
function disposeBodies(group: Object3D): void {
  group.traverse((object) => {
    // The bodies of copies belong to the building kit
    if (object instanceof InstancedMesh) object.dispose();
    else if (isMesh(object) && !object.userData.shared) object.geometry.dispose();
    const picture: unknown = object.userData.ownPicture;
    if (picture instanceof Texture) {
      picture.dispose();
      if (isMesh(object))
        [object.material].flat().forEach((material) => {
          material.dispose();
        });
    }
  });
}
