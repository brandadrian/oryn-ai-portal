// The building kit of the whole city, see world/building-kit/
import { createRandomFor, type Random } from '../../../shared/random';
import { BuildingKit } from '../../../world/building-kit/building-kit';
import { FacadeDetail } from '../../../world/building-kit/facade/facade-detail';
import { createPosterSheet } from '../../../world/building-kit/poster-pictures';
import { DistanceSwitch } from '../../../world/rendering/distance-switch';
import { content, measured } from '../core/loaded-data';
import { game } from '../core/state';
import { parts } from '../parts';

export let cityKit: BuildingKit;
let detail: FacadeDetail;
/** Trees and small things of the old town */
export let byDistance: DistanceSwitch;

export const dice: (id: number | string) => Random = createRandomFor;

/** Below 1 when the device is too slow for all details */
export const detailScale = {
  get value(): number {
    return detail.scale;
  },
  set value(scale: number) {
    detail.scale = byDistance.scale = scale;
  },
};

export function buildFacades(): void {
  detail.addTo(parts.renderer.S, game.batch, cityKit.parts);
}

export function facadeDetail(): void {
  detail.update(parts.renderer.C.position);
  byDistance.update(parts.renderer.C.position);
}

export function setup(): void {
  const { signs, trades } = content.oldTownShops;
  const shops = { signs, trades, kinds: measured.names.kinds };
  cityKit = new BuildingKit(parts.renderer.rand, shops, {
    posters: createPosterSheet(content.posters, parts.levels.DETAIL.big),
    hasLargePictures: parts.levels.DETAIL.big,
    cityLook: content.facades.city,
  });
  detail = new FacadeDetail(parts.levels.DETAIL);
  byDistance = new DistanceSwitch();
}
