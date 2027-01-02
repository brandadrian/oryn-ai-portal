// Line of sight from the camera: is a place in the picture and not hidden by houses?

export interface Eye {
  x: number;
  z: number;
  /** Direction of view as for vehicles: 0 north, a quarter turn east */
  yaw: number;
  /** Vertical field of view in degrees */
  fov: number;
  aspect: number;
}

export function isSeen(
  eye: Eye,
  isSolid: (x: number, z: number) => boolean,
  x: number,
  z: number,
  r = 4,
): boolean {
  const dx = x - eye.x;
  const dz = z - eye.z;
  const l = Math.hypot(dx, dz);
  if (l < r + 3) return true;
  if (l > 260) return false;
  const f = dx * Math.sin(eye.yaw) - dz * Math.cos(eye.yaw);
  const q = Math.abs(dx * Math.cos(eye.yaw) + dz * Math.sin(eye.yaw));
  const t = Math.tan((eye.fov * Math.PI) / 360) * eye.aspect;
  if (f < -r || q > Math.max(0, f) * t + r * 1.6) return false;
  for (let s = 2; s < l - r; s += 1.2) if (isSolid(eye.x + (dx / l) * s, eye.z + (dz / l) * s)) return false;
  return true;
}

/** Is the middle or one of the ends of a vehicle seen? */
export function isCarSeen(
  seen: (x: number, z: number, r?: number) => boolean,
  x: number,
  z: number,
  a: number,
  hl: number,
): boolean {
  return (
    seen(x, z) ||
    seen(x + Math.sin(a) * hl, z - Math.cos(a) * hl, 1.5) ||
    seen(x - Math.sin(a) * hl, z + Math.cos(a) * hl, 1.5)
  );
}
