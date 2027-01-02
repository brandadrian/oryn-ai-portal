import {
  MeshBasicMaterial,
  MeshStandardMaterial,
  type IUniform,
  type WebGLProgramParametersWithUniforms,
} from 'three';

const SHEEN = 'vec3(0.55,0.66,0.66)';
/** Gusts ripple some parts of the pond, the others lie still as a mirror */
const WAVES = `#include <normal_fragment_maps>
vec2 q=vW.xz;float tm=waterTime;
float gust=smoothstep(-.5,1.3,sin(q.x*.061+tm*.05+sin(q.y*.083)*1.7)+sin(q.y*.097-tm*.04+q.x*.034)*.8);
vec2 wd=vec2(sin(q.x*.9+tm*.8+sin(q.y*.5+tm*.5)*1.3)+sin(q.y*1.7-tm*1.1+q.x*.3)*.6,cos(q.y*.8-tm*.7+sin(q.x*.6)*1.2)+cos(q.x*1.9+tm*.9)*.6);
vec2 fine=vec2(sin(q.x*4.3+q.y*2.1+tm*1.9)+sin(q.x*7.1-q.y*3.7+tm*2.6)*.6,cos(q.y*5.1-q.x*1.7-tm*1.6)+cos(q.y*8.3+q.x*2.9-tm*2.9)*.6);
fine*=1./(1.+dot(fwidth(q),fwidth(q))*9.);
wd=wd*(.25+.75*gust)+fine*(.12+.5*gust);
normal=normalize(normal+(viewMatrix*vec4(wd.x,0.,wd.y,0.)).xyz*.035);`;
/** The reflection below shines through, more when seen flat. Each ripple covers or opens it a little, which breaks it up */
const GLOSS = `#include <opaque_fragment>
float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.2),rip=(wd.x+wd.y)*.5;
gl_FragColor.rgb+=${SHEEN}*(.015+.1*fr)*smoothstep(.6,1.8,rip);
gl_FragColor.a=clamp(.9-.46*fr+.13*rip,.4,.95);`;

function addWaves(shader: WebGLProgramParametersWithUniforms, time: IUniform<number>): void {
  shader.uniforms.waterTime = time;
  shader.vertexShader =
    'varying vec3 vW;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;',
    );
  shader.fragmentShader =
    'uniform float waterTime;varying vec3 vW;\n' +
    shader.fragmentShader
      .replace('#include <normal_fragment_maps>', WAVES)
      .replace('#include <opaque_fragment>', GLOSS);
}

/** Dark green with gentle waves. The reflection below shines through. */
export function createWaterMaterial(time: IUniform<number>): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    color: 0x14240d,
    roughness: 0.12,
    envMapIntensity: 0.35,
    metalness: 0,
    transparent: true,
  });
  material.onBeforeCompile = (shader) => {
    addWaves(shader, time);
  };
  return material;
}

/** Only writes the depth, so that the city below the surface stays hidden behind the reflection. */
export const createWaterGate = (): MeshBasicMaterial =>
  new MeshBasicMaterial({
    color: 0xa9bccb,
    fog: false,
    colorWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 2,
  });
