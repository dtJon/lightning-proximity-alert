import AsyncStorage from "@react-native-async-storage/async-storage";
import { ICoords, IStrike, getDistanceInMeters } from "../shared";
import { setClock } from "../shared/time";
import * as config from "../config";
import { ISimSession, SESSION_SECONDS, placeStrikes } from "./replay";

const STORAGE_KEY = "simSession";
/** Moving further than this from the storm's origin starts a new storm. */
export const MOVE_RESET_METRES = 50_000;

let session: ISimSession | null = null;
let strikes: IStrike[] = [];

const realNow = () => Math.floor(Date.now() / 1000);

/** Virtual time: starts with the session and runs `simSpeed` times faster. */
export const virtualNow = (real = realNow()) =>
  session
    ? session.startedAt + (real - session.startedAt) * config.simSpeed
    : real;

const elapsedVirtual = () => (session ? virtualNow() - session.startedAt : 0);

const use = (next: ISimSession) => {
  session = next;
  strikes = placeStrikes(next);
  setClock(() => Math.floor(virtualNow()));
};

const start = async (origin: ICoords): Promise<ISimSession> => {
  const next = { id: realNow().toString(36), startedAt: realNow(), origin };
  use(next);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
};

/**
 * The storm session for a query at `location`. Carries on a saved session after
 * a reload; starts a new one when there is none, the last has ended, or you
 * have moved too far from where it started.
 */
export const ensureSession = async (
  location: ICoords,
): Promise<ISimSession> => {
  if (!session) {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    if (saved) use(JSON.parse(saved));
  }
  if (
    !session ||
    elapsedVirtual() > SESSION_SECONDS ||
    getDistanceInMeters(session.origin, location) > MOVE_RESET_METRES
  ) {
    return start(location);
  }
  return session;
};

/** Starts the storm again from the beginning, around the same place. */
export const replay = async (): Promise<ISimSession | null> =>
  session ? start(session.origin) : null;

/** All strikes of the current session. */
export const sessionStrikes = (): IStrike[] => strikes;

/** For tests: forget the session and go back to the real clock. */
export const resetSession = () => {
  session = null;
  strikes = [];
  setClock(realNow);
};
