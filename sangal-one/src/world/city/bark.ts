// Trunks of all trees. Close to the camera the leaves are left out, so the trunks there are left out with them
import { MeshLambertMaterial, type IUniform } from 'three';

export const BARK_COLOR = 0x6b5a48;
/** Trunks further to the side hide nobody. They stay until most of their crown is left out. */
const VIEW_HALF_WIDTH_M = 2.2;
const SIDE_LATER_M = 2;

/** Whole trunks closer to the camera than `clearance` are not drawn, so that none ends in the air without its crown. */
export function createBark(clearance: IUniform<number>, color = BARK_COLOR): MeshLambertMaterial {
  const material = new MeshLambertMaterial({ color });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.leafClear = clearance;
    shader.vertexShader =
      'uniform float leafClear;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `#ifdef USE_INSTANCING
vec3 root=(viewMatrix*modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz;
if(-root.z<leafClear-(abs(root.x)<${VIEW_HALF_WIDTH_M}?0.:${SIDE_LATER_M.toFixed(1)}))transformed=vec3(0.);
#endif
#include <project_vertex>`,
      );
  };
  return material;
}
