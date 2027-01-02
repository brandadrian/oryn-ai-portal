// Turns the values of content/<year>/daylight.json into tone mapping and the sky that glass and paint mirror
import {
  BackSide,
  Color,
  Mesh,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  type Texture,
  type WebGLRenderer,
} from 'three';
import type { Light } from '../../content/schemas/daylight';

const VERTEX = `
varying vec3 direction;
void main() {
  direction = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const FRAGMENT = `
uniform vec3 zenith;
uniform vec3 horizon;
uniform vec3 ground;
uniform float strength;
varying vec3 direction;
void main() {
  float up = direction.y;
  vec3 color = up > 0.0 ? mix(horizon, zenith, sqrt(up)) : mix(horizon, ground, min(1.0, -up * 6.0));
  gl_FragColor = vec4(color * strength, 1.0);
}`;

/** The picture that glass and paint mirror: a plain sky with its horizon, made once on the graphics card. */
export function createSkyReflection(
  renderer: WebGLRenderer,
  { zenith, horizon, ground, strength }: NonNullable<Light['mirrored']>,
): Texture {
  const material = new ShaderMaterial({
    side: BackSide,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: {
      zenith: { value: new Color(zenith) },
      horizon: { value: new Color(horizon) },
      ground: { value: new Color(ground) },
      strength: { value: strength },
    },
  });
  const geometry = new SphereGeometry(10, 32, 16);
  const scene = new Scene().add(new Mesh(geometry, material));
  const generator = new PMREMGenerator(renderer);
  const { texture } = generator.fromScene(scene);
  generator.dispose();
  geometry.dispose();
  material.dispose();
  return texture;
}
