// Renderer, camera and light of the whole game
import {
  DirectionalLight,
  FogExp2,
  HemisphereLight,
  PCFShadowMap,
  PCFSoftShadowMap,
  PerspectiveCamera,
  WebGLRenderer,
  type Scene,
} from 'three';

export interface ShadowDetail {
  soft: boolean;
  /** Width of the picture of the shadows */
  shadow: number;
  bias: number;
}

/** Shadows are drawn up to this distance from the player */
const SHADOW_REACH_M = 100;
const HAZE_COLOR = 0xe7e3dc;
const HAZE_DENSITY = 0.0021;

/** Shadows are only drawn again when `shadowMap.needsUpdate` is set. */
export function createRenderer({ soft }: ShadowDetail): WebGLRenderer {
  const renderer = new WebGLRenderer({ antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = soft ? PCFSoftShadowMap : PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  return renderer;
}

export const createCamera = (): PerspectiveCamera => new PerspectiveCamera(70, 1, 0.14, 2600);

/** `pixels` is the most pixels per CSS pixel. */
export function resizeRenderer(renderer: WebGLRenderer, pixels: number): void {
  renderer.setPixelRatio(Math.min(pixels, window.devicePixelRatio));
  renderer.setSize(window.innerWidth, window.innerHeight);
}

export function fitCamera(camera: PerspectiveCamera): void {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}

/** Haze, light of the sky and sun. Returns the sun, it moves with the player. */
export function addLights(scene: Scene, { shadow, bias }: ShadowDetail): DirectionalLight {
  scene.fog = new FogExp2(HAZE_COLOR, HAZE_DENSITY);
  scene.add(new HemisphereLight(0xe3ecff, 0xeadcc6, 1.65));
  const sun = new DirectionalLight(0xfff0de, 2.42);
  scene.add(sun, sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(shadow);
  const { camera } = sun.shadow;
  Object.assign(camera, {
    left: -SHADOW_REACH_M,
    right: SHADOW_REACH_M,
    top: SHADOW_REACH_M,
    bottom: -SHADOW_REACH_M,
    far: 400,
  });
  camera.updateProjectionMatrix();
  sun.shadow.normalBias = bias;
  sun.shadow.bias = -0.00012;
  return sun;
}
