import type { Line } from './track-lines';

export const clip = (line: Line, from: number, to: number): Line =>
  line.filter(([x]) => x >= from && x <= to);

/** Points every 1.6 m between the given ones, only those from `from` to `to` in x */
export function between(line: Line, from: number, to: number): Line {
  const points: Line = [];
  for (let i = 1; i < line.length; i++) {
    const [x, z] = line[i - 1] ?? [0, 0];
    const [toX, toZ] = line[i] ?? [0, 0];
    const count = Math.ceil(Math.hypot(toX - x, toZ - z) / 1.6);
    for (let step = 0; step < count; step++) {
      const along = x + ((toX - x) * step) / count;
      if (along >= from && along <= to) points.push([along, z + ((toZ - z) * step) / count]);
    }
  }
  return points;
}

/** The line moved to its side */
export const shift = (line: Line, distance: number): Line =>
  line.map(([x, z], i) => {
    const [first, second] = line[Math.max(0, i - 1)] ?? [x, z];
    const [third, fifth] = line[Math.min(line.length - 1, i + 1)] ?? [x, z];
    const length = Math.hypot(third - first, fifth - second) || 1;
    return [x - ((fifth - second) / length) * distance, z + ((third - first) / length) * distance];
  });

/** `count + 1` points evenly along the line */
export function sample(line: Line, count: number): Line {
  const lengths = [0];
  for (let i = 1; i < line.length; i++) {
    const [x, z] = line[i - 1] ?? [0, 0];
    const [toX, toZ] = line[i] ?? [0, 0];
    lengths.push((lengths[i - 1] ?? 0) + Math.hypot(toX - x, toZ - z));
  }
  return Array.from({ length: count + 1 }, (_, step) => {
    const target = ((lengths.at(-1) ?? 0) * step) / count;
    let i = 1;
    while (i < lengths.length - 1 && (lengths[i] ?? 0) < target) i++;
    const share = (target - (lengths[i - 1] ?? 0)) / ((lengths[i] ?? 0) - (lengths[i - 1] ?? 0));
    const [x, z] = line[i - 1] ?? [0, 0];
    const [toX, toZ] = line[i] ?? [0, 0];
    return [x + (toX - x) * share, z + (toZ - z) * share];
  });
}
