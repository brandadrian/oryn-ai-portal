// The Oberstrasse as on the aerial photo. Drawn by world/places/oberstrasse/, content in content/2027/oberstrasse.json
import { drawOberstrasse } from '../../../../world/places/oberstrasse/markings';
import { content } from '../../core/loaded-data';
import { parts } from '../../parts';

const HEDGE = { height: 0.7, width: 0.5, color: 0x3d5c2a };

export function setup(): void {
  const { oberstrasse } = content;
  const { landmark, QUARTER_HOUSES } = parts.districtBuild;
  for (const [id, roof] of Object.entries(oberstrasse.roofs))
    QUARTER_HOUSES[id] = { ...QUARTER_HOUSES[id], roof: Number.parseInt(roof.slice(1), 16) };

  const { districts } = parts.districts;
  const places = [
    ...oberstrasse.road,
    ...oberstrasse.paved.flat(),
    ...[...oberstrasse.zebras, ...oberstrasse.bays, ...oberstrasse.stops, ...oberstrasse.hedges].flat(),
  ];
  for (const key of new Set(places.map(([x, z]) => districts.keyAt(x, z))))
    landmark(key, (tile, group, batch) => {
      const isHere = (x: number, z: number) => districts.keyAt(x, z) === key;
      const heightAt = (x: number, z: number) => parts.districts.tileHeight(tile, x, z);
      group.add(drawOberstrasse(oberstrasse, heightAt, isHere));
      for (const [from, to] of oberstrasse.hedges) {
        const [x, z] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
        if (!isHere(x, z)) continue;
        const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
        const turn = Math.atan2(from[1] - to[1], to[0] - from[0]);
        batch.box([x, HEDGE.height / 2, z], [length, HEDGE.height, HEDGE.width], HEDGE.color, turn);
      }
    });
}
