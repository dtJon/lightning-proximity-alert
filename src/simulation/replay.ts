import {
  ICoords,
  ISearchStrikesQuery,
  IStrike,
  getDistanceInMeters,
} from "../shared";

const storm: {
  durationSeconds: number;
  strikes: [number, number, number][];
} = require("./storm.json");

/** Virtual seconds of clear sky before the first strike. */
/*
 * Tuned so a viewer at 1x sees, in real time: the first strikes at the west
 * edge of the map at T+0:28, Prepare at T+2:04, Shelter at T+3:10, the last
 * strike within 10 miles about T+4:47, and All Clear 30 minutes after that.
 * The storm starts nearer and moves faster than a real one so the wait is short.
 */
export const LEAD_IN_SECONDS = 10;
/** The 71-minute recording is compressed into this many virtual seconds. */
export const PLAYBACK_SECONDS = 400;
/** Where the storm's centre starts, relative to you: this far west. */
export const START_EAST_METRES = -50_000;
/** How far the storm drifts east over the playback, so it crosses you. */
export const DRIFT_EAST_METRES = 70_000;
/** The status window and the all-clear countdown. */
export const ALL_CLEAR_SECONDS = 30 * 60;
/** A session lasts until the storm has passed and the countdown has run out. */
export const SESSION_SECONDS =
  LEAD_IN_SECONDS + PLAYBACK_SECONDS + ALL_CLEAR_SECONDS + 60;

export interface ISimSession {
  id: string;
  /** Real epoch seconds when the session started; virtual time starts here too. */
  startedAt: number;
  /** Where the storm is centred: your position when the session started. */
  origin: ICoords;
}

const METRES_PER_DEGREE = 111_320;

const offset = ({ lat, lon }: ICoords, east: number, north: number) => ({
  lat: lat + north / METRES_PER_DEGREE,
  lon: lon + east / (METRES_PER_DEGREE * Math.cos((lat * Math.PI) / 180)),
});

/** Every strike of the storm, placed around the session origin in virtual time. */
export const placeStrikes = (session: ISimSession): IStrike[] =>
  storm.strikes.map(([t, east, north], i) => {
    const progress = t / storm.durationSeconds;
    const timestamp =
      session.startedAt +
      LEAD_IN_SECONDS +
      Math.round(progress * PLAYBACK_SECONDS);
    const point = offset(
      session.origin,
      east + START_EAST_METRES + DRIFT_EAST_METRES * progress,
      north,
    );
    return {
      id: `sim-${session.id}-${i}`,
      timestamp,
      dateTimeISO: new Date(timestamp * 1000).toISOString(),
      pulseType: "CG",
      point,
      lat: point.lat,
      lon: point.lon,
    };
  });

/**
 * Answers a strikes/distance query the way the server did: strikes from
 * `secondsAgo` before `now` up to `now`, within `distanceKm`, newest first,
 * at most `size`.
 */
export const searchStrikes = (
  strikes: IStrike[],
  { lat, lon, secondsAgo, distanceKm, size = 200 }: ISearchStrikesQuery,
  now: number,
): IStrike[] =>
  strikes
    .filter(
      (s) =>
        s.timestamp <= now &&
        s.timestamp >= now - secondsAgo &&
        getDistanceInMeters({ lat, lon }, s.point) <= distanceKm * 1000,
    )
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, size);
