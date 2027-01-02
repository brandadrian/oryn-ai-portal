import { isArched, type BridgeShape, type BridgeStyle, type Pier } from '../../../domain/city/bridge';
import type { BridgeFaces } from './bridge-faces';

export const CONCRETE = 0xb4afa4;
export const STONE = 0xa69c88;
export const STEEL = 0x74858a;
/** Higher piers are thicker */
const TALL_M = 25;
const WIDE_M = 22;

export const bodyColorOf = (style: BridgeStyle | undefined): number => {
  if (isArched(style)) return STONE;
  return style === 'truss' ? STEEL : CONCRETE;
};

/** Several round piers with a beam on top */
function drawPierRow(faces: BridgeFaces, pier: Pier, [left, right]: BridgeShape['reach']): void {
  const { foot, top } = pier;
  const width = right - left;
  const shares = width > WIDE_M ? [0.18, 0.5, 0.82] : [0.22, 0.78];
  for (const share of shares) {
    const middle = left + width * share;
    const size = { left: middle - 0.55, right: middle + 0.55, foot, top: top - 0.7 };
    faces.pier(pier, { ...size, half: top - foot > TALL_M ? 0.9 : 0.5, slope: 0.008 }, CONCRETE);
  }
  const at = (across: number) => pier.at(0, across, top - 0.4);
  faces.beam(at(left + 0.5), at(right - 0.5), [1.1, 0.8], CONCRETE);
}

function drawSinglePier(faces: BridgeFaces, pier: Pier, [left, right]: BridgeShape['reach']): void {
  const { foot, top } = pier;
  const width = right - left;
  const isTall = top - foot > TALL_M;
  const size = { left: left + width * 0.2, right: right - width * 0.2, foot, top };
  faces.pier(pier, { ...size, half: isTall ? 1.3 : 0.45, slope: isTall ? 0.014 : 0 }, CONCRETE);
}

export function drawPier(faces: BridgeFaces, { kind, style, reach }: BridgeShape, pier: Pier): void {
  const [left, right] = reach;
  const { foot, top } = pier;
  const width = right - left;
  if (style === 'truss') {
    faces.pier(pier, { left: left - 0.4, right: right + 0.4, foot, top, half: 1.7, slope: 0.028 }, STONE);
  } else if (pier.isOnArch) {
    for (const middle of [left + 1.2, right - 1.2]) {
      const size = { left: middle - 0.4, right: middle + 0.4, foot: foot + 1.5, top };
      faces.pier(pier, { ...size, half: 0.4, slope: 0 }, CONCRETE);
    }
  } else if ((width > 7 && top - foot > 5 && kind !== 'motorway') || width > WIDE_M) {
    drawPierRow(faces, pier, reach);
  } else drawSinglePier(faces, pier, reach);
}
