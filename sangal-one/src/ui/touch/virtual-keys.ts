/** Presses keys for the buttons and the joystick, so that the game only has to know the keyboard. */
export class VirtualKeys {
  readonly #down = new Set<string>();

  press(code: string): void {
    if (this.#down.has(code)) return;
    this.#down.add(code);
    this.#send('keydown', code);
  }

  release(code: string): void {
    if (this.#down.delete(code)) this.#send('keyup', code);
  }

  releaseAll(): void {
    for (const code of [...this.#down]) this.release(code);
  }

  #send(type: 'keydown' | 'keyup', code: string): void {
    window.dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true }));
  }
}
