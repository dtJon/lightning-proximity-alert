/**
 * Runtime settings, read from EXPO_PUBLIC_* environment variables at build time.
 * (Expo inlines EXPO_PUBLIC_* values into the bundle.)
 */
export const num = (value: string | undefined, fallback: number): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && value !== "" && value !== undefined
    ? parsed
    : fallback;
};

export const flag = (value: string | undefined, fallback: boolean): boolean =>
  value === undefined ? fallback : value.toLowerCase() === "true";

export const enableLogging = flag(
  process.env.EXPO_PUBLIC_ENABLE_LOGGING,
  false,
);

export const minutesOfHistoricalStrikesBigView = num(
  process.env.EXPO_PUBLIC_MINUTES_OF_HISTORICAL_STRIKES_BIG_VIEW,
  30,
);

export const minutesOfHistoricalStrikes = num(
  process.env.EXPO_PUBLIC_MINUTES_OF_HISTORICAL_STRIKES,
  30,
);

export const refreshApiTimerIntervalSeconds = num(
  process.env.EXPO_PUBLIC_REFRESH_API_TIMER_INTERVAL_SECONDS,
  15,
);

/** Shows the simulation label and replays the recorded storm. On unless set to "false". */
export const demoMode = flag(process.env.EXPO_PUBLIC_DEMO_MODE, true);

/**
 * How much faster than real time the simulated storm and the countdown run.
 * 1 is real time; raise it (e.g. 10) to test a whole storm quickly.
 */
export const simSpeed = num(process.env.EXPO_PUBLIC_SIM_SPEED, 1);

/** In demo mode you are in downtown Denver, where the venues are and the storm plays. */
export const demoPosition = { lat: 39.7392, lon: -104.9903 };
