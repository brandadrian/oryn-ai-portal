// The leaves of all trees: darker inside the crown, and they move in the wind (FR-104, points 8 to 11)
import type { IUniform, MeshLambertMaterial, Texture } from 'three';
import { createRandomFor } from '../../shared/random';
import { createLeafPicture, createStillLeaves } from './tree-crown';

const PICTURE_SEED = 1048;
/** Trees further away than this stand still, in between the wind gets weaker */
const WIND_M = { full: 40, none: 60 };

/** How dark a leaf is: the middle of the crown and its underside get less light */
const SHADE = `
float crownOut=length(position);
vCrownLight=mix(.45,1.,smoothstep(.35,1.05,crownOut))*mix(.78,1.,smoothstep(-.8,.9,position.y));`;

/** The crown sways more at its outside, and every leaf trembles for itself. The trunk is another body. */
const WIND = `
#ifdef USE_INSTANCING
vec3 tree=instanceMatrix[3].xyz;
float windNear=1.-smoothstep(${WIND_M.full}.,${WIND_M.none}.,distance(tree.xz,cameraPosition.xz));
if(windNear>0.){
  float sway=sin(leafWind*1.1+tree.x*.13+tree.z*.17)+.4*sin(leafWind*2.3+tree.x*.7);
  float leafHash=fract(float(gl_VertexID/6)*.7548777);
  float tremble=sin(leafWind*(2.6+2.*leafHash)+leafHash*40.);
  transformed.xz+=vec2(sway*.02*crownOut,sway*.008*crownOut)*windNear;
  transformed+=vec3(tremble,.6*tremble,-tremble)*.011*windNear;
}
#endif`;

const COLOR = `
float leafGrey=dot(diffuseColor.rgb,vec3(.3,.59,.11));
diffuseColor.rgb=mix(vec3(leafGrey),diffuseColor.rgb,.9)*vCrownLight*vec3(.74,.78,.7);`;

/** A phone has little memory and gets a picture of half the width. */
export const paintLeafPicture = (isLarge: boolean): Texture =>
  createLeafPicture(createRandomFor(PICTURE_SEED), isLarge ? 1 : 0.5);

/** Without `wind` the leaves stand still. Materials with the same look share one `picture`. */
export function createLeaves(
  clearance: IUniform<number>,
  wind: IUniform<number> | null,
  picture: Texture,
): MeshLambertMaterial {
  const material = createStillLeaves(clearance, picture);
  const former = material.onBeforeCompile.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    former(shader, renderer);
    if (wind) shader.uniforms.leafWind = wind;
    shader.vertexShader =
      `varying float vCrownLight;${wind ? 'uniform float leafWind;' : ''}\n` +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `${SHADE}${wind ? WIND : ''}\n#include <project_vertex>`,
      );
    shader.fragmentShader =
      'varying float vCrownLight;\n' +
      shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>${COLOR}`);
  };
  material.customProgramCacheKey = () => `leaves${wind ? '-wind' : ''}`;
  return material;
}
