export type CharacterId = 'saba' | 'ueli';

/** Who the player is without a choice. */
const DEFAULT_CHARACTER: CharacterId = 'saba';
const LARGEST_NOD = 0.35;

/** The stored choice may be missing or come from an older version of the game. */
export const toCharacterId = (stored: string | null | undefined): CharacterId =>
  stored === 'ueli' ? 'ueli' : DEFAULT_CHARACTER;

/** Saba boxes and grumbles, Ueli is friendly and greets. */
export const isBoxer = (id: CharacterId): boolean => id === 'saba';

/** The head sways a little all the time and nods to where the player looks. `pitch` is null in a vehicle. */
export function headPose(milliseconds: number, pitch: number | null): { nod: number; turn: number } {
  const look = pitch === null ? 0 : Math.max(-LARGEST_NOD, Math.min(LARGEST_NOD, -pitch * 0.5));
  return {
    nod: 0.03 * Math.sin(milliseconds * 0.0011) - look,
    turn: 0.16 * Math.sin(milliseconds * 0.00043) * Math.sin(milliseconds * 0.0017),
  };
}
