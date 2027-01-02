// Joins the finished old town to a few bodies, see world/city/join-old-town.ts
import { joinOldTown } from '../../../world/city/join-old-town';
import type { SignMaterials } from '../../../world/building-kit/sign-materials';
import { parts } from '../parts';

export function setup(): void {
  const facades: { cityKit: { signs: SignMaterials } } = parts.facades;
  const { big: isLarge, signs: signScale } = parts.levels.DETAIL;
  joinOldTown(parts.renderer.S, facades.cityKit.signs, { sheetPx: isLarge ? 4096 : 2048, signScale });
}
