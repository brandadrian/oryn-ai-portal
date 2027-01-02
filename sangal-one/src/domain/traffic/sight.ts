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
  radius = 4,
): boolean {
  const dx = x - eye.x;
  const dz = z - eye.z;
  const len = Math.hypot(dx, dz);
  if (len < radius + 3) return true;
  if (len > 260) return false;
  const share = dx * Math.sin(eye.yaw) - dz * Math.cos(eye.yaw);
  const next = Math.abs(dx * Math.cos(eye.yaw) + dz * Math.sin(eye.yaw));
  const along = Math.tan((eye.fov * Math.PI) / 360) * eye.aspect;
  if (share < -radius || next > Math.max(0, share) * along + radius * 1.6) return false;
  for (let side = 2; side < len - radius; side += 1.2)
    if (isSolid(eye.x + (dx / len) * side, eye.z + (dz / len) * side)) return false;
  return true;
}

/** Is the middle or one of the ends of a vehicle seen? */
export function isCarSeen(
  seen: (x: number, z: number, radius?: number) => boolean,
  x: number,
  z: number,
  angle: number,
  hl: number,
): boolean {
  return (
    seen(x, z) ||
    seen(x + Math.sin(angle) * hl, z - Math.cos(angle) * hl, 1.5) ||
    seen(x - Math.sin(angle) * hl, z + Math.cos(angle) * hl, 1.5)
  );
}
