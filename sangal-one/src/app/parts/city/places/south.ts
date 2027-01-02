// The south of the city. Drawn by world/places/south/, content in content/2027/south.json
import { LineFrame } from '../../../../shared/geometry';
import { createRandomFor } from '../../../../shared/random';
import { South } from '../../../../world/places/south/south';
import type { SouthWater } from '../../../../world/places/south/south-tile';
import { content } from '../../core/loaded-data';
import { parts } from '../../parts';

/** The Mühlegg uses its surfaces and letters too */
export let south: South;

const water: SouthWater = {
  shoreNear: (tile, x, z, distance) => parts.water.waterShore(tile, x, z, distance),
  isInside: (area, x, z, margin) => parts.water.waterInside(area, x, z, margin),
  addRaft: (tile, raft) => {
    parts.water.waterRaft(tile, raft);
  },
  addDeck: (tile, [x, z], [halfLength, halfWidth], turn, height) => {
    const frame = new LineFrame({ x, z }, Math.cos(turn), -Math.sin(turn));
    parts.water.waterDeck(tile, { frame, halfLength, halfWidth, height });
  },
};

function addHooks(): void {
  const { paintHooks, tileHooks } = parts.districtBuild;
  // Before the other places, because they already need the changed tile
  tileHooks.unshift((tile, phase) => {
    if (!phase) south.changeTile(tile);
  });
  paintHooks.push((tile, context, phase) => {
    if (!phase) south.paintGround(tile, context);
  });
  tileHooks.push((tile, phase) => {
    if (!phase) south.dressTile(tile);
  });
}

function addLandmarks(): void {
  const { landmark } = parts.districtBuild;
  const { placeTools } = parts.placeTools;
  for (const key of south.bathingTiles)
    landmark(key, (tile, _group, batch) => {
      south.drawPonds(placeTools(), batch, tile);
    });
  landmark(South.CHURCH_TILE, (tile, group, batch) => {
    south.drawChurchHill(placeTools(), batch, tile, group);
  });
  landmark(South.STATION_TILE, (tile, _group, batch) => {
    south.drawUpperStation(placeTools(), batch, tile);
  });
}

export function setup(): void {
  const city = { water, quarterHouses: parts.districtBuild.QUARTER_HOUSES, randomFor: createRandomFor };
  south = new South(parts.placeTools.placeTools(), city, content.south, content.dreiweieren.kiosk);
  south.changeHouses();
  addHooks();
  addLandmarks();
}
