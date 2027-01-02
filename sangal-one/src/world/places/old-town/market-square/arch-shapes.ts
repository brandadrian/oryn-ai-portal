import { ExtrudeGeometry, Shape, ShapeGeometry, type BufferGeometry } from 'three';

export type Outline = [x: number, y: number][];
/** Half width, height of the springing line and of the crown. A crown higher than springing plus half width is pointed. */
export type ArchSize = readonly [half: number, springing: number, crown: number];

const SEGMENTS = 8;

/** Left half of an arch from the springing line to the crown, then mirrored to the right */
export function archCurve([half, springing, crown]: ArchSize, segments = SEGMENTS): Outline {
  const rise = crown - springing;
  const radius = (half * half + rise * rise) / (2 * half);
  const end = Math.asin(Math.min(1, rise / radius));
  const left: Outline = [];
  for (let i = 0; i <= segments; i++) {
    const angle = (end * i) / segments;
    left.push([-half + radius - radius * Math.cos(angle), springing + radius * Math.sin(angle)]);
  }
  return [
    ...left,
    ...left
      .slice(0, -1)
      .reverse()
      .map(([x, y]): [number, number] => [-x, y]),
  ];
}

export function shapeOf(outline: readonly (readonly [number, number])[]): Shape {
  const shape = new Shape();
  outline.forEach(([x, y], i) => {
    if (i) shape.lineTo(x, y);
    else shape.moveTo(x, y);
  });
  return shape;
}

/** Bodies of arches, each size made once */
export class ArchShapes {
  readonly #made = new Map<string, BufferGeometry>();

  /** Ring of width `width` around an arch, `depth` deep */
  ring(size: ArchSize, width: number, depth: number): BufferGeometry {
    const [half, springing, crown] = size;
    return this.#once(
      `r${[half, springing, crown, width, depth].join(',')}`,
      () =>
        new ExtrudeGeometry(
          shapeOf([
            [-half, 0],
            ...archCurve(size),
            [half, 0],
            [half + width, 0],
            ...archCurve([half + width, springing, crown + width]).reverse(),
            [-half - width, 0],
          ]),
          { depth, bevelEnabled: false },
        ),
    );
  }

  /** Flat arch for glass, with the picture once across the opening */
  pane(size: ArchSize): BufferGeometry {
    const [half, , crown] = size;
    return this.#once(`p${size.join(',')}`, () => {
      const geometry = new ShapeGeometry(shapeOf([[-half, 0], ...archCurve(size), [half, 0]]));
      const positions = geometry.attributes.position;
      const uvs = geometry.attributes.uv;
      if (!positions || !uvs) return geometry;
      for (let i = 0; i < positions.count; i++)
        uvs.setXY(i, positions.getX(i) / half / 2 + 0.5, positions.getY(i) / crown);
      return geometry;
    });
  }

  /** Any other flat body, by its name */
  extruded(key: string, outline: Outline, depth: number): BufferGeometry {
    return this.#once(key, () => new ExtrudeGeometry(shapeOf(outline), { depth, bevelEnabled: false }));
  }

  #once(key: string, make: () => BufferGeometry): BufferGeometry {
    let geometry = this.#made.get(key);
    if (!geometry) {
      geometry = make();
      this.#made.set(key, geometry);
    }
    return geometry;
  }
}
