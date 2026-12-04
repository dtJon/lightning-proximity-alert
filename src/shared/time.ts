let clock = (): number => Math.floor(Date.now() / 1000);

/**
 * Replaces the clock behind nowSeconds(). The simulated storm runs on a virtual
 * clock, so the countdown, marker fading and strike queries all follow it.
 */
export const setClock = (next: () => number) => {
  clock = next;
};

/** The current time in epoch seconds, or `override` when it is given. */
export const nowSeconds = (override: number = 0): number => {
  if (override == 0) {
    return clock();
  } else return override;
};
