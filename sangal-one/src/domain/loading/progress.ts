/** Share of the finished parts between 0 and 1. It never goes back. */
export class Progress {
  #share = 0;

  update(finished: number, total: number): number {
    const share = total > 0 ? Math.min(1, finished / total) : 1;
    this.#share = Math.max(this.#share, share);
    return this.#share;
  }
}
