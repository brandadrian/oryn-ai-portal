// The bellows between two parts of a bus: a row of frames that are wide and narrow in turns
import { BoxGeometry, MeshStandardMaterial, type Vector3 } from 'three';

/** Number of folds of the bellows between two parts */
export const FOLDS = 11;
/** Middle of the bellows above the street */
export const FOLD_HEIGHT = 1.72;

export const createFold = (): BoxGeometry => new BoxGeometry(2.4, 2.72, 0.1);
export const createFoldMaterial = (): MeshStandardMaterial =>
  new MeshStandardMaterial({ color: 0x84868a, roughness: 0.9 });

/** Every second fold is a little smaller and longer */
export function sizeFold(size: Vector3, index: number): Vector3 {
  const isNarrow = index % 2 === 1;
  return size.set(isNarrow ? 0.955 : 1, isNarrow ? 0.955 : 1, isNarrow ? 1.6 : 1);
}
