import { FrontSide } from 'three';
import type { MultergasseContent } from '../../../../content/schemas/multergasse';
import type { CityBatch } from '../../../building-kit/city-batch';
import type { PlaceTools } from '../../../building-kit/place-tools';
import { SignSheet } from '../../../building-kit/sign-sheet';
import type { MeasuredCity } from '../measured-city';
import { drawNameSign } from './name-sign';
import { drawPaving } from './paving';
import { drawProp } from './props';
import { findStreetWalls, type MultergasseSite } from './site';
import { drawBalcony, drawBrick, drawFront, drawLettering, drawStreetPlate } from './wall-details';

/** Paving, shop fronts, balconies, hanging name signs and things in front of the shops */
export function drawMultergasse(
  tools: PlaceTools,
  batch: CityBatch,
  street: MultergasseContent,
  city: MeasuredCity,
): void {
  const sheet = new SignSheet(2048, 1024);
  const walls = findStreetWalls(batch, street, city);
  const letterMaterial = sheet.material.clone();
  letterMaterial.side = FrontSide;
  letterMaterial.userData.placed = true;
  const site: MultergasseSite = { tools, batch, street, sheet, letterMaterial, walls };
  drawPaving(site);
  for (const front of street.fronts) drawFront(site, front);
  for (const panel of street.brickPanels) drawBrick(site, panel);
  for (const balcony of street.balconies) drawBalcony(site, balcony);
  for (const lettering of street.lettering) drawLettering(site, lettering);
  for (const plate of street.streetPlates) drawStreetPlate(site, plate);
  for (const sign of street.nameSigns) drawNameSign(site, sign);
  for (const prop of street.props) drawProp(site, prop);
}
