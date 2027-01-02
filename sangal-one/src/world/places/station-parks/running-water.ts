// Moving water of a small fountain: the surface with waves, the falling jet and the foam below it
import {
  CatmullRomCurve3,
  CircleGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  RingGeometry,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
  type IUniform,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { FountainContent } from '../../../content/schemas/station-parks';
import { radians } from '../../../domain/city/stand-places';
import { createWaterMaterial } from '../../city/water/water-materials';

const JET_RADIUS_M = 0.022;
const FOAM_RADIUS_M = 0.2;
/** Width of the shallow water around a sculpture */
const POOL_M = 0.9;
/** Below 1 a sculpture widens mostly near its foot */
const FLARE = 0.75;
const SURFACE_COLOR = 0x3f6a6c;
/** Streaks that run down the jet */
const STREAKS = `float s=sin((vUv.x*9.-waterTime*11.)+sin(vUv.y*12.6)*1.5)*sin(vUv.x*23.-waterTime*17.+vUv.y*6.3);
diffuseColor.a=.5+.35*s;`;
/** Rings that run outwards from the middle and fade */
const RINGS = `float r=length(vUv-.5)*2.;
diffuseColor.a=(1.-smoothstep(.55,1.,r))*(.3+.45*max(0.,sin(r*13.-waterTime*9.))+.5*(1.-smoothstep(0.,.3,r)));`;

/** Clear white water whose pattern is computed, so that it needs no picture in the memory */
function createSpray(time: IUniform<number>, pattern: string): MeshStandardMaterial {
  const spray = new MeshStandardMaterial({
    color: 0xe6f3f6,
    roughness: 0.15,
    transparent: true,
    depthWrite: false,
    defines: { STANDARD: '', USE_UV: '' },
  });
  spray.onBeforeCompile = (shader) => {
    shader.uniforms.waterTime = time;
    shader.fragmentShader =
      'uniform float waterTime;\n' +
      shader.fragmentShader.replace(
        '#include <alphamap_fragment>',
        `#include <alphamap_fragment>\n${pattern}`,
      );
  };
  // Without a key of their own both would share the program of the first
  spray.customProgramCacheKey = () => pattern;
  return spray;
}

function createMaterials() {
  const time = { value: 0 };
  const surface = createWaterMaterial(time);
  surface.color.set(SURFACE_COLOR);
  return { time, surface, jet: createSpray(time, STREAKS), foam: createSpray(time, RINGS) };
}

let shared: ReturnType<typeof createMaterials> | undefined;
const materials = (): ReturnType<typeof createMaterials> => (shared ??= createMaterials());

/** Waves as long as the surface is in the picture, the jets beside it move with it */
function addSurface(group: Group, shape: BufferGeometry): void {
  const { surface, time } = materials();
  const pool = new Mesh(shape.rotateX(-Math.PI / 2), surface);
  pool.onBeforeRender = () => {
    time.value = performance.now() / 1000;
  };
  group.add(pool);
}

/** Jets and foam are one mesh each, however many there are */
function addSpray(group: Group, jets: BufferGeometry[], foams: BufferGeometry[]): void {
  const { jet, foam } = materials();
  group.add(new Mesh(mergeGeometries(jets), jet));
  if (!foams.length) return;
  const splash = new Mesh(mergeGeometries(foams), foam);
  splash.position.y = 0.012;
  splash.renderOrder = 1;
  group.add(splash);
}

export interface Jet {
  /** Mouth above the surface and how far it is from the middle */
  height: number;
  from: number;
  reach: number;
  /** Direction in radians, 0 falls to +z */
  turn: number;
}

function jetShape({ height, from, reach, turn }: Jet): BufferGeometry {
  const way = [
    [height, 0],
    [height * 0.9, 0.45],
    [height * 0.55, 0.8],
    [0, 1],
  ].map(([up = 0, share = 0]) => new Vector3(0, up, from + reach * share));
  return new TubeGeometry(new CatmullRomCurve3(way), 12, JET_RADIUS_M, 7).rotateY(turn);
}

const foamShape = ({ from, reach, turn }: Jet): BufferGeometry =>
  new CircleGeometry(FOAM_RADIUS_M, 18)
    .rotateX(-Math.PI / 2)
    .translate((from + reach) * Math.sin(turn), 0, (from + reach) * Math.cos(turn));

/** Water of a basin with its jets. Stands with the surface at the origin. */
export function createBasinWater(
  size: { length: number; width: number } | { radius: number },
  jets: readonly Jet[],
): Group {
  const group = new Group();
  const shape =
    'radius' in size ? new CircleGeometry(size.radius, 32) : new PlaneGeometry(size.length, size.width);
  addSurface(group, shape);
  addSpray(group, jets.map(jetShape), jets.map(foamShape));
  return group;
}

/** Water that runs down the folds of a sculpture and stands in a shallow ring around it. Its foot is the origin. */
export function createRunningFilm(sculpture: FountainContent<'sculpture'>): Group {
  const { height, foot, top, streams, lean, twist } = sculpture;
  const group = new Group();
  const ring = new RingGeometry(foot[0] * 0.6, foot[0] + POOL_M, 32);
  addSurface(group, ring.translate(lean, 0, 0));
  const jets = Array.from({ length: streams }, (_, stream) => {
    const points = [1, 0.8, 0.6, 0.4, 0.2, 0].map((up) => {
      const angle = ((stream + 0.25) / streams) * 2 * Math.PI + radians(twist) * up;
      const girth = (side: 0 | 1) => foot[side] - (foot[side] - top[side]) * up ** FLARE;
      return new Vector3(
        Math.cos(angle) * girth(0) + lean * (1 - up),
        up * height,
        Math.sin(angle) * girth(1),
      );
    });
    return new TubeGeometry(new CatmullRomCurve3(points), 16, JET_RADIUS_M * 1.3, 5);
  });
  addSpray(group, jets, []);
  return group;
}
