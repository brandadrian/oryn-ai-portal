import { DoubleSide, Group, MeshBasicMaterial, Shape, ShapeGeometry, type Object3D } from 'three';
import { addMesh } from '../../rendering/meshes';

const STARS = 5;
const CORNERS = 10;
const CIRCLE_RADIUS = 0.3;
const ABOVE_FEET = 1.95;
/** Radians per second. */
const SPIN = 5;

function createStarShape(): Shape {
  const shape = new Shape();
  for (let i = 0; i < CORNERS; i++) {
    const radius = i % 2 ? 0.045 : 0.105;
    const angle = (i * Math.PI) / 5;
    shape[i ? 'lineTo' : 'moveTo'](Math.sin(angle) * radius, Math.cos(angle) * radius);
  }
  return shape;
}

/** Stars that circle above the head of somebody who was hit. */
export class DizzyStars {
  readonly group = new Group();

  constructor(addToScene: (object: Object3D) => void) {
    const geometry = new ShapeGeometry(createStarShape());
    const material = new MeshBasicMaterial({ color: 0xffd94a, side: DoubleSide });
    for (let i = 0; i < STARS; i++) {
      const angle = i * Math.PI * 0.4;
      const at = [Math.sin(angle) * CIRCLE_RADIUS, 0, Math.cos(angle) * CIRCLE_RADIUS] as const;
      addMesh(this.group, geometry, material, at).castShadow = false;
    }
    this.group.visible = false;
    addToScene(this.group);
  }

  /** `feet` is where the dizzy person stands, null hides the stars. `view` is the direction of the player. */
  update(feet: { x: number; y: number; z: number } | null, seconds: number, view: number): void {
    this.group.visible = feet !== null;
    if (!feet) return;
    this.group.position.set(feet.x, feet.y + ABOVE_FEET, feet.z);
    this.group.rotation.y += seconds * SPIN;
    for (const star of this.group.children) star.rotation.y = -this.group.rotation.y - view;
  }
}
