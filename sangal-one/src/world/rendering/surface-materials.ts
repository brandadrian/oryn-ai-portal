import type { MeshStandardMaterial } from 'three';

/** Surfaces that the whole city shares. Everything with the same material is drawn in one go. */
export interface SurfaceMaterials {
  /** Paving of the old town */
  paving: MeshStandardMaterial;
  /** Paving around the abbey */
  abbeyPaving: MeshStandardMaterial;
  grass: MeshStandardMaterial;
  street: MeshStandardMaterial;
  /** Roof tiles */
  roof: MeshStandardMaterial;
}
