// Cuts a rectangular opening out of a wall made of triangles
/** Place on the wall with the values that belong to it, such as the place in the picture */
export type WallCorner = readonly number[];
/** The first two values of a corner are its place along and above the foot of the wall */
export interface Opening {
  left: number;
  right: number;
  bottom: number;
  top: number;
}

const between = (from: WallCorner, to: WallCorner, share: number): WallCorner =>
  from.map((value, i) => value + ((to[i] ?? 0) - value) * share);

/** Divides an outline at a line. `axis` 0 is along, 1 is up. Returns the part below the line and the one above it. */
function divide(outline: readonly WallCorner[], axis: 0 | 1, line: number): [WallCorner[], WallCorner[]] {
  const below: WallCorner[] = [];
  const above: WallCorner[] = [];
  outline.forEach((corner, i) => {
    const next = outline[(i + 1) % outline.length] ?? corner;
    const [here, there] = [(corner[axis] ?? 0) - line, (next[axis] ?? 0) - line];
    if (here <= 0) below.push(corner);
    if (here >= 0) above.push(corner);
    if (here * there < 0) {
      const crossing = between(corner, next, here / (here - there));
      below.push(crossing);
      above.push(crossing);
    }
  });
  return [below, above];
}

/** What is left of a triangle outside the opening, again as triangles */
export function cutOpening(triangle: readonly WallCorner[], opening: Opening): WallCorner[][] {
  const [left, fromLeft] = divide(triangle, 0, opening.left);
  const [middle, right] = divide(fromLeft, 0, opening.right);
  const [below, fromBottom] = divide(middle, 1, opening.bottom);
  const [, above] = divide(fromBottom, 1, opening.top);
  return [left, right, below, above].flatMap((outline) =>
    outline.slice(2).map((corner, i) => [outline[0] ?? corner, outline[i + 1] ?? corner, corner]),
  );
}
