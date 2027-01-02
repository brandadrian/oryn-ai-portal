import { Mesh, MeshLambertMaterial, type IUniform, type Object3D, type Texture } from 'three';
import type { DistrictMap } from '../../../domain/city/district-map';
import { addMesh } from '../../rendering/meshes';
import { createGroundGrid } from './tile-ground';

/** Lower than the tiles, so that it does not shine through them */
const BELOW_TILES_M = 3;

/** Coarse ground with the map as its picture. It is only drawn further away than `from` and outside the old town. */
export function addHorizon(
  scene: Object3D,
  { area, far, farGrid }: DistrictMap,
  map: Texture,
  from: IUniform<number>,
): Mesh {
  const [step, columns, rows] = farGrid;
  const geometry = createGroundGrid(
    [columns, rows],
    { x0: area[0], z0: area[2], step },
    (index) => (far[index] ?? 0) / 10 - BELOW_TILES_M,
  );
  const material = new MeshLambertMaterial({ map, color: 0xffffff });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.horizonFrom = from;
    shader.vertexShader =
      'varying vec2 vFar;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFar=position.xz;');
    shader.fragmentShader =
      'uniform float horizonFrom;varying vec2 vFar;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        'if(distance(vFar,cameraPosition.xz)<horizonFrom||vFar.x>-345.&&vFar.x<225.&&vFar.y>-415.&&vFar.y<254.)discard;\n#include <map_fragment>\ndiffuseColor.rgb=diffuseColor.rgb*1.5+.06;',
      );
  };
  const mesh = addMesh(scene, geometry, material);
  mesh.castShadow = mesh.receiveShadow = false;
  return mesh;
}
