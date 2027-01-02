import { Group } from 'three';
import type { UnderpassContent, UnderpassesContent } from '../../../content/schemas/underpasses';
import type { UnderpassLayout } from '../../../domain/underpass/layout';
import { FaceBatch } from '../../building-kit/face-batch';
import { ShapeBuilder } from '../../building-kit/shape-builder';
import { drawFurniture } from './furniture';
import { drawGuideLines } from './guide-lines';
import { drawLights } from './lights';
import type { UnderpassMaterials } from './materials';
import { drawBeams, drawRoom } from './rooms';
import { drawShops } from './shops';
import type { Site } from './site';
import { drawWay } from './ways';

/** Draws one underpass. All underpasses share the same materials. */
export function createUnderpass(
  content: UnderpassContent,
  layout: UnderpassLayout,
  shopFronts: UnderpassesContent['shopFronts'],
  materials: UnderpassMaterials,
): Group {
  const faces = new FaceBatch();
  const shapes = new ShapeBuilder(faces, materials);
  const site: Site = { content, layout, shopFronts, materials, faces, shapes };
  for (const room of layout.rooms) drawRoom(site, room);
  for (const way of layout.ways) drawWay(site, way);
  drawShops(site);
  drawGuideLines(site);
  for (const room of layout.rooms) drawLights(site, room);
  drawBeams(site);
  drawFurniture(site);
  const group = new Group();
  faces.addMeshesTo(group);
  return group;
}
