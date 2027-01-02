export interface Spot {
  x: number;
  z: number;
}

export interface StandLayout {
  turn: number;
  pointAt: (right: number, front: number) => Spot;
  counter: Spot;
  trudiPlace: Spot;
  /** From her place at the grill around the counter into the street. */
  wayOut: [Spot, Spot, Spot];
}

/** Places around a stand at (x, z) whose front looks the way `facing` says. `right` and `front` are in metres. */
export function standLayout(stand: Spot, facing: number): StandLayout {
  const turn = Math.PI - facing;
  const pointAt = (right: number, front: number): Spot => ({
    x: stand.x + right * Math.cos(turn) + front * Math.sin(turn),
    z: stand.z - right * Math.sin(turn) + front * Math.cos(turn),
  });
  return {
    turn,
    pointAt,
    counter: pointAt(0, 1.5),
    trudiPlace: pointAt(2.6, 0.9),
    wayOut: [pointAt(-0.2, -0.95), pointAt(1.9, -0.95), pointAt(2.6, 0.9)],
  };
}
