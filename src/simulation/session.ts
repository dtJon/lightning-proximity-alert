import AsyncStorage from "@react-native-async-storage/async-storage";
import { ICoords, IStrike, getDistanceInMeters } from "../shared";
import { setClock } from "../shared/time";
import * as config from "../config";
import { ISimSession, SESSION_SECONDS, placeStrikes } from "./replay";

/** Where earlier versions saved the session; removed on the first query. */
export const OLD_STORAGE_KEY = "simSession";
/** Moving further than this from the storm's origin starts a new storm. */
export const MOVE_RESET_METRES = 50_000;

// Kept in memory only: a cold start (the app was killed and reopened) is a new
// process, so it begins a fresh storm. Resuming from the background keeps it.
let session: ISimSession | null = null;
let strikes: IStrike[] = [];
let oldSaveRemoved = false;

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

const start = (origin: ICoords): ISimSession => {
  const next = { id: realNow().toString(36), startedAt: realNow(), origin };
  use(next);
  return next;
};

/**
 * The storm session for a query at `location`. Starts a new one when there is
 * none (the first query since the app started), the last has ended, or you have
 * moved too far from where it started.
 */
export const ensureSession = async (
  location: ICoords,
): Promise<ISimSession> => {
  if (!oldSaveRemoved) {
    oldSaveRemoved = true;
    await AsyncStorage.removeItem(OLD_STORAGE_KEY);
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

/** For tests: forget the session and go back to the real clock, as a restart does. */
export const resetSession = () => {
  session = null;
  strikes = [];
  oldSaveRemoved = false;
  setClock(realNow);
};
