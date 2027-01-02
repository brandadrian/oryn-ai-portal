/** Pictures that take longer than this appear later */
const PATIENCE_MS = 8000;

export interface FirstPictureWorld {
  /** Number of pictures of the city that were drawn so far */
  drawn: () => number;
  pendingPictures: () => number;
  nextFrame: () => Promise<unknown>;
  now: () => number;
}

/** Resolves when the city is on the screen with its pictures, so that no empty view is ever uncovered. */
export async function firstPicture({
  drawn,
  pendingPictures,
  nextFrame,
  now,
}: FirstPictureWorld): Promise<void> {
  const until = now() + PATIENCE_MS;
  while (pendingPictures() > 0 && now() < until) await nextFrame();
  // One more picture with everything in it, and one frame until the screen shows it
  const before = drawn();
  while (drawn() <= before) await nextFrame();
  await nextFrame();
}
