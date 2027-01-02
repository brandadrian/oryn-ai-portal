import type { Camera, Mesh, Scene, WebGLRenderer } from 'three';
import { isMesh } from './meshes';

/**
 * Draws everything once, even what lies behind the camera. All shapes, pictures and shaders are on the
 * graphics card then, and the first look around does not hang.
 */
export function drawEverythingOnce(renderer: WebGLRenderer, scene: Scene, camera: Camera): void {
  const culled: Mesh[] = [];
  scene.traverse((object) => {
    if (isMesh(object) && object.frustumCulled) culled.push(object);
  });
  for (const mesh of culled) mesh.frustumCulled = false;
  renderer.render(scene, camera);
  for (const mesh of culled) mesh.frustumCulled = true;
}
