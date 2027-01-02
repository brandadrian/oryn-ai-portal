import type { Facade } from './facade';

export interface Classic {
  color: number;
  /** Pediment, arch, cornice or nothing */
  style?: 'giebel' | 'bogen' | 'sims' | '';
  wood?: number;
}

function drawArched(
  facade: Facade,
  [middle, y]: readonly [number, number],
  [width, height]: readonly [number, number],
  { color, wood = 0xf4f1ea }: Classic,
): void {
  facade.put('arch', [middle, y, 0.06], [width, height / 1.9, 1], 0xcfd8dc);
  facade.put('rund', [middle, y, 0], [width, height / 1.9, 1.2], color);
  facade.put('part', [middle, y, 0.1], [0.07, height * 0.9, 0.06], wood);
  facade.put('part', [middle, y + height * 0.16, 0.1], [width, 0.07, 0.06], wood);
}

/** Classical window: reveals, casements and, by style, pediment, arch or cornice */
export function drawClassicWindow(
  facade: Facade,
  [middle, y]: readonly [number, number],
  [width, height]: readonly [number, number],
  look: Classic,
): void {
  const { color, style = '', wood = 0xf4f1ea } = look;
  if (style === 'bogen') {
    drawArched(facade, [middle, y], [width, height], look);
    return;
  }
  facade.put('pane', [middle, y, 0.07], [width, height, 1], 0xcfd8dc);
  facade.put('frame', [middle, y, 0.05], [width, height, 1], color);
  facade.put('sash', [middle, y, 0.07], [width, height, 1], wood);
  if (style === 'giebel') {
    facade.put('part', [middle, y + height / 2 + 0.25, 0.14], [width * 1.5, 0.16, 0.4], color);
    for (const side of [-1, 1])
      facade.put(
        'part',
        [middle + side * width * 0.38, y + height / 2 + 0.56, 0.14],
        [width * 0.86, 0.14, 0.4],
        color,
        -side * 0.42,
      );
  }
  if (style === 'sims')
    facade.put('part', [middle, y + height / 2 + 0.22, 0.14], [width * 1.45, 0.24, 0.4], color);
}

/** Statue in a niche */
export function drawNiche(facade: Facade, [middle, y]: readonly [number, number], color: number): void {
  facade.put('nische', [middle, y, 0.06], [1.1, 1.5, 1], 0xa9977c);
  facade.put('rund', [middle, y, 0], [1.1, 1.5, 1.3], color);
  facade.put('kugel', [middle, y - 0.45, 0.22], [0.5, 1.2, 0.42], 0xb89a72);
  facade.put('kugel', [middle, y + 0.35, 0.22], [0.42, 0.7, 0.36], 0xb89a72);
  facade.put('kugel', [middle, y + 0.85, 0.24], [0.25, 0.3, 0.26], 0xb89a72);
}
