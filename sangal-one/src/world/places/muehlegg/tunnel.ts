import type { Site } from './site';
import { TRACK_M, YAW, type Slope } from './slope';

/** Mouth of the tunnel: ashlar wall with an arch, rock above */
export function drawTunnel(site: Site, slope: Slope): void {
  const { quarry } = site.materials;
  const [x, y, z] = slope.at(TRACK_M);
  const mouth = site.south.place(x, z, YAW - Math.PI / 2);
  mouth.wall(quarry, -3.6, y - 3, 3.6, y + 5, -0.3, 2.4);
  for (const side of [-1, 1]) mouth.side(quarry, side * 3.6, y - 3, y + 5, -3.5, -0.3, 2.4);
  mouth.box(0, y + 5.1, -0.6, 7.6, 0.3, 1.1, 0x8f8b7e);
  mouth.kit('arch', 0, y + 1.75, -0.1, 2.9, 1.95, 0x0b0c0c);
  for (let i = 0; i < 9; i++) {
    const angle = (Math.PI * i) / 8;
    mouth.box(
      1.62 * Math.cos(angle),
      y + 2.02 + 1.62 * Math.sin(angle),
      -0.1,
      0.5,
      0.42,
      0.45,
      i % 2 ? 0xa09a8a : 0x8f8978,
      angle - Math.PI / 2,
    );
  }
  for (const side of [-1, 1])
    for (let step = 0; step < 5; step++)
      mouth.box(side * 1.62, y - 0.2 + step * 0.46, -0.1, 0.42, 0.42, 0.45, step % 2 ? 0x9c9686 : 0xaaa494);
}
