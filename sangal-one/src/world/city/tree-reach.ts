// A tree of the districts is drawn with leaves nearby and as a simple body far away, decided tree by tree
import type { Material } from 'three';

/** Leaves out the trees that are further from the camera than `reach` (near crowns) or nearer (far crowns). */
export function showTreesByDistance(material: Material, reach: { value: number }, isFar: boolean): void {
  const former = material.onBeforeCompile.bind(material);
  const formerKey = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    former(shader, renderer);
    shader.uniforms.treeReach = reach;
    shader.vertexShader =
      'uniform float treeReach;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `if(distance(instanceMatrix[3].xz,cameraPosition.xz)${isFar ? '<=' : '>'}treeReach)transformed=vec3(0.);\n#include <project_vertex>`,
      );
  };
  material.customProgramCacheKey = () => `${formerKey}|reach${isFar ? 'far' : 'near'}`;
}
