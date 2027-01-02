// Moving water of a small fountain: the surface with waves, the falling jet and the foam below it
import {
  CatmullRomCurve3,
  CircleGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  TubeGeometry,
  Vector3,
  type IUniform,
  type Texture,
} from 'three';
import { paintTexture } from '../../rendering/canvas-texture';
import { createWaterMaterial } from '../../city/water/water-materials';

const PICTURE_PX = 64;
const STREAKS = 26;
const FALLS_PER_SECOND = 1.7;
const FOAM_BEATS_PER_SECOND = 1.3;
const JET_RADIUS_M = 0.022;
const SURFACE_COLOR = 0x3f6a6c;

/** Bright streaks on a clear ground. They run along the jet, so that it seems to fall. */
function paintStreaks(): Texture {
  return paintTexture(PICTURE_PX, PICTURE_PX, (context) => {
    context.clearRect(0, 0, PICTURE_PX, PICTURE_PX);
    for (let streak = 0; streak < STREAKS; streak++) {
      const along = (streak * 37) % PICTURE_PX;
      context.fillStyle = `rgba(255,255,255,${0.35 + ((streak * 13) % 10) / 20})`;
      context.fillRect(along, (streak * 23) % PICTURE_PX, 14 + ((streak * 7) % 20), 3);
    }
  });
}

function paintFoam(): Texture {
  return paintTexture(PICTURE_PX, PICTURE_PX, (context) => {
    const middle = PICTURE_PX / 2;
    const shine = context.createRadialGradient(middle, middle, 2, middle, middle, middle);
    shine.addColorStop(0, 'rgba(255,255,255,0.9)');
    shine.addColorStop(0.45, 'rgba(255,255,255,0.25)');
    shine.addColorStop(0.6, 'rgba(255,255,255,0.45)');
    shine.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = shine;
    context.fillRect(0, 0, PICTURE_PX, PICTURE_PX);
  });
}

interface Materials {
  surface: MeshStandardMaterial;
  jet: MeshStandardMaterial;
  foam: MeshStandardMaterial;
  time: IUniform<number>;
}

function createMaterials(): Materials {
  const time = { value: 0 };
  const surface = createWaterMaterial(time);
  surface.color.set(SURFACE_COLOR);
  const clear = { transparent: true, depthWrite: false, roughness: 0.15 };
  return {
    time,
    surface,
    jet: new MeshStandardMaterial({ ...clear, color: 0xe6f3f6, map: paintStreaks() }),
    foam: new MeshStandardMaterial({ ...clear, map: paintFoam() }),
  };
}

let shared: Materials | undefined;

export interface WaterShape {
  /** Length and width of the surface */
  size: readonly [length: number, width: number];
  /** Mouth of the spout above the surface and how far the jet reaches, along the width */
  mouth: readonly [height: number, back: number];
  reach: number;
}

/** Stands with its surface at the origin. The water only moves while it is in the picture. */
export function createRunningWater({
  size: [length, width],
  mouth: [height, back],
  reach,
}: WaterShape): Group {
  const { surface, jet, foam, time } = (shared ??= createMaterials());
  const group = new Group();
  const pool = new Mesh(new PlaneGeometry(length, width).rotateX(-Math.PI / 2), surface);
  const fall = new CatmullRomCurve3([
    new Vector3(0, height, back),
    new Vector3(0, height * 0.9, back + reach * 0.45),
    new Vector3(0, height * 0.55, back + reach * 0.8),
    new Vector3(0, 0, back + reach),
  ]);
  const stream = new Mesh(new TubeGeometry(fall, 12, JET_RADIUS_M, 7), jet);
  const splash = new Mesh(new CircleGeometry(0.2, 18).rotateX(-Math.PI / 2), foam);
  splash.position.set(0, 0.012, back + reach);
  splash.renderOrder = 1;
  pool.onBeforeRender = () => {
    time.value = performance.now() / 1000;
  };
  stream.onBeforeRender = () => {
    const now = performance.now() / 1000;
    if (jet.map) jet.map.offset.x = -((now * FALLS_PER_SECOND) % 1);
    const beat = (now * FOAM_BEATS_PER_SECOND) % 1;
    splash.scale.setScalar(0.75 + beat * 0.5);
  };
  group.add(pool, stream, splash);
  return group;
}
