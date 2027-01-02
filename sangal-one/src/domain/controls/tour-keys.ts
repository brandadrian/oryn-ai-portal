/** Position in the tour of the old town for the keys 1 to 9 and 0, which stands for the tenth stop. */
export function tourStop(code: string): number | null {
  const digit = /^Digit(\d)$/.exec(code)?.[1];
  return digit === undefined ? null : (Number(digit) + 9) % 10;
}
