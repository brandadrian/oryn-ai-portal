import { NoColorSpace, Vector2, Vector4, type MeshStandardMaterial, type Texture } from 'three';
import type { Box } from '../../../domain/levels/level-map';
import type { TilePlace } from '../../../domain/city/tile';
import type { Random } from '../../../shared/random';
import { addGrain, paintTexture } from '../../rendering/canvas-texture';

const GRIT_PX = 256;

/** Grey noise that makes painted ground look rough from nearby. */
export function createGrit(random: Random): Texture {
  const texture = paintTexture(GRIT_PX, GRIT_PX, (context, fill) => {
    fill(0, 0, GRIT_PX, GRIT_PX, '#808080');
    for (let i = 0; i < 900; i++) {
      const tone = Math.trunc(100 + random() * 56);
      const [x, y] = [random() * GRIT_PX, random() * GRIT_PX];
      fill(x, y, 1 + random() * 3, 1 + random() * 3, `rgb(${tone},${tone},${tone})`);
    }
    addGrain(context, 54, random);
  });
  texture.colorSpace = NoColorSpace;
  return texture;
}

/**
 * Fine grain, spots and large patches. The three layers are turned against each other, so that no tile shows,
 * and from far away the picture pyramid makes them calm.
 */
const GRAIN = `diffuseColor.rgb*=1.+.7*(texture2D(grit,vGrit*.43).g-.5)
+.4*(texture2D(grit,mat2(.8,.6,-.6,.8)*vGrit*.061).g-.5)
+.5*(texture2D(grit,mat2(.6,-.8,.8,.6)*vGrit*.0093).g-.5);`;

/** Lays the noise over a material, by the place on the ground. */
export function addGrit(material: MeshStandardMaterial, grit: () => Texture): MeshStandardMaterial {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.grit = { value: grit() };
    shader.vertexShader =
      'varying vec2 vGrit;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrit=position.xz;');
    shader.fragmentShader =
      'uniform sampler2D grit;varying vec2 vGrit;\n' +
      shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n${GRAIN}`);
  };
  return material;
}

/** From the middle of a tile to its edge, with a little more */
const TILE_REACH_M = 110;

/** Leaves the ground out at the openings of underpasses. Needs a material with grit. */
export function cutOpenings(
  material: MeshStandardMaterial,
  openings: readonly Box[],
  { cx, cz }: TilePlace,
): MeshStandardMaterial {
  const near = openings.filter(({ frame, halfLength, halfWidth }) => {
    const reach = TILE_REACH_M + halfLength + halfWidth;
    return Math.abs(frame.x - cx) < reach && Math.abs(frame.z - cz) < reach;
  });
  if (!near.length) return material;
  const count = near.length;
  const frames = near.map(({ frame }) => new Vector4(frame.x, frame.z, frame.ux, frame.uz));
  const sizes = near.map(({ halfLength, halfWidth }) => new Vector2(halfLength, halfWidth));
  const addFormer = material.onBeforeCompile.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    addFormer(shader, renderer);
    shader.uniforms.holeA = { value: frames };
    shader.uniforms.holeB = { value: sizes };
    shader.fragmentShader =
      `uniform vec4 holeA[${count}];uniform vec2 holeB[${count}];\n` +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `for(int i=0;i<${count};i++){vec2 d=vGrit-holeA[i].xy;if(abs(dot(d,holeA[i].zw))<holeB[i].x&&abs(d.y*holeA[i].z-d.x*holeA[i].w)<holeB[i].y)discard;}\n#include <map_fragment>`,
      );
  };
  material.customProgramCacheKey = () => `boden${count}`;
  return material;
}
