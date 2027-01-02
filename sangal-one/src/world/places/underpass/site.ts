import type { UnderpassContent, UnderpassesContent } from '../../../content/schemas/underpasses';
import type { UnderpassLayout } from '../../../domain/underpass/layout';
import type { FaceBatch } from '../../building-kit/face-batch';
import type { ShapeBuilder } from '../../building-kit/shape-builder';
import type { UnderpassMaterials } from './materials';

/** What every part of an underpass needs for drawing */
export interface Site {
  content: UnderpassContent;
  shopFronts: UnderpassesContent['shopFronts'];
  layout: UnderpassLayout;
  materials: UnderpassMaterials;
  faces: FaceBatch;
  shapes: ShapeBuilder;
}

/** Metres that one picture of floor, wall or roof covers */
export const PICTURE_M = 2.4;
export const SHADOW_COLOR = 0x2a241c;
export const ROOF_COLOR = 0xf4f1ea;
