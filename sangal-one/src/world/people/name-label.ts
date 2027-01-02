import * as THREE from 'three';
import { releaseCanvasAfterUpload } from '../rendering/canvas-memory';

const WIDTH = 512;
const HEIGHT = 128;
const METRES_WIDE = 1.3;

/** A small sign above the head: the name and, below it, a note such as «Parodie». */
export function createNameLabel(name: string, note: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext('2d');
  if (context) {
    context.fillStyle = '#0c2a19cc';
    context.beginPath();
    context.roundRect(4, 4, WIDTH - 8, HEIGHT - 8, 30);
    context.fill();
    context.textAlign = 'center';
    context.fillStyle = '#ffffff';
    context.font = '700 46px Arial';
    context.fillText(name, WIDTH / 2, 56, WIDTH - 40);
    context.fillStyle = '#bfe5cb';
    context.font = '400 34px Arial';
    context.fillText(note, WIDTH / 2, 102, WIDTH - 40);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: releaseCanvasAfterUpload(texture),
      transparent: true,
      depthWrite: false,
    }),
  );
  sprite.scale.set(METRES_WIDE, (METRES_WIDE * HEIGHT) / WIDTH, 1);
  return sprite;
}
