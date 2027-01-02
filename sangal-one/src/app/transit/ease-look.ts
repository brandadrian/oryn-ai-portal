/** The view swings back to the front as fast at every frame rate. The factor is meant for 1/60 s. */
export const easeLook = (look: number, dt: number): number => look * 0.96 ** (dt * 60);
