import type { Material } from 'three';
import type { BankEntrance, KantonalbankContent } from '../../../content/schemas/kantonalbank';
import type { Random } from '../../../shared/random';
import type { GroundHeight } from '../../building-kit/batch-meshes';
import type { CityBatch } from '../../building-kit/city-batch';
import type { Mason } from '../../building-kit/masonry/mason';
import type { OutlineSide } from '../../building-kit/masonry/outline';

export interface BankMaterials {
  concrete: Material;
  spandrel: Material;
  soffit: Material;
  cladding: Material;
  roof: Material;
  /** The lit hall behind the glass of the ground floor */
  hallGlass: Material;
  letters: Material;
  /** Dark sides of the letters */
  letterEdges: Material;
}

export type BankColors = Record<keyof KantonalbankContent['colors'], number>;

/** What all parts of the bank are drawn with */
export interface BankDrawing {
  /** Always visible */
  main: CityBatch;
  /** Joints, railings and lamps, only visible from nearby */
  near: CityBatch;
  materials: BankMaterials;
  colors: BankColors;
  content: KantonalbankContent;
  groundAt: GroundHeight;
  /** Own sequence of this house, for the blinds */
  random: Random;
}

/** One side of the building with everything that is drawn on it */
export interface BankSide extends OutlineSide {
  mason: Mason;
  entrance: BankEntrance | undefined;
  /** Number of windows side by side */
  bays: number;
  bay: number;
}
