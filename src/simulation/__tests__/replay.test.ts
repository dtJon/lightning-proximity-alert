import { simSpeed } from "../../config";
import {
  ALL_CLEAR_SECONDS,
  LEAD_IN_SECONDS,
  PLAYBACK_SECONDS,
  SESSION_SECONDS,
  START_SKIP_SECONDS,
  placeStrikes,
  searchStrikes,
} from "../replay";
import {
  IStrike,
  INNER_CIRCLE_RADIUS,
  OUTER_CIRCLE_RADIUS,
  getDistanceInMeters,
} from "../../shared";

const DENVER = { lat: 39.7392, lon: -104.9903 };
const session = { id: "t", startedAt: 1_000_000, origin: DENVER };
const strikes = placeStrikes(session);
const query = (now: number, distanceKm = 74, size = 200) =>
  searchStrikes(
    strikes,
    { ...DENVER, secondsAgo: ALL_CLEAR_SECONDS, distanceKm, size },
    now,
  );

describe("placeStrikes", () => {
  it("places all 319 recorded strikes, as IStrike, in order of the recording", () => {
    expect(strikes).toHaveLength(319);
    const start = session.startedAt + LEAD_IN_SECONDS - START_SKIP_SECONDS;
    for (const s of strikes) {
      expect(s.id).toMatch(/^sim-t-\d+$/);
      expect(s.timestamp).toBeGreaterThanOrEqual(start);
      expect(s.timestamp).toBeLessThanOrEqual(start + PLAYBACK_SECONDS);
      expect(s.point).toEqual({ lat: s.lat, lon: s.lon });
      expect(new Date(s.dateTimeISO!).getTime()).toBe(s.timestamp * 1000);
    }
    expect(new Set(strikes.map((s) => s.id)).size).toBe(319);
  });

  it("back-fills the storm before the session start, all beyond 20 miles", () => {
    const past = strikes.filter((s) => s.timestamp <= session.startedAt);
    expect(past.length).toBeGreaterThan(30);
    for (const s of past) {
      expect(getDistanceInMeters(DENVER, s.point)).toBeGreaterThan(
        OUTER_CIRCLE_RADIUS,
      );
    }
  });
});

describe("searchStrikes", () => {
  const mid = session.startedAt + LEAD_IN_SECONDS + PLAYBACK_SECONDS / 2;

  it("returns the back-filled storm on the first query", () => {
    expect(query(session.startedAt).length).toBeGreaterThan(30);
  });

  it("keeps only strikes in the time window and radius, newest first", () => {
    const found = query(mid, 30);
    expect(found.length).toBeGreaterThan(0);
    for (const s of found) {
      expect(s.timestamp).toBeLessThanOrEqual(mid);
      expect(s.timestamp).toBeGreaterThanOrEqual(mid - ALL_CLEAR_SECONDS);
      expect(getDistanceInMeters(DENVER, s.point)).toBeLessThanOrEqual(30_000);
    }
    const times = found.map((s) => s.timestamp);
    expect(times).toEqual([...times].sort((a, b) => b - a));
  });

  it("caps the result at size", () => {
    expect(query(mid, 500, 5)).toHaveLength(5);
  });
});

describe("the storm over a session", () => {
  it("goes All Clear, Prepare, Shelter, then back to All Clear", () => {
    const seen: string[] = [];
    for (let t = 0; t <= SESSION_SECONDS; t += 15) {
      const found = query(session.startedAt + t);
      const d = found.map((s) => getDistanceInMeters(DENVER, s.point));
      const status = d.some((m) => m < INNER_CIRCLE_RADIUS)
        ? "shelter"
        : d.some((m) => m < OUTER_CIRCLE_RADIUS)
          ? "prepare"
          : "clear";
      if (seen[seen.length - 1] !== status) seen.push(status);
    }
    expect(seen.slice(0, 3)).toEqual(["clear", "prepare", "shelter"]);
    expect(seen[seen.length - 1]).toBe("clear");
  });
});

describe("the demo schedule, in real time at the default speed", () => {
  const speed = simSpeed;
  // Real seconds after the session starts when each band first gets a strike.
  const firstReal = (within: (s: IStrike) => boolean) =>
    (Math.min(...strikes.filter(within).map((s) => s.timestamp)) -
      session.startedAt) /
    speed;
  const distance = (s: IStrike) => getDistanceInMeters(DENVER, s.point);
  const EDGE = 37_000; // half the width of the 46-mile map

  it("runs at 3x by default", () => {
    expect(speed).toBe(3);
  });

  it("opens with the storm already on the map", () => {
    expect(firstReal((s) => distance(s) < EDGE)).toBeLessThanOrEqual(0);
  });

  it("turns Prepare about T+0:45 and Shelter about T+2:43", () => {
    const prepare = firstReal((s) => distance(s) < OUTER_CIRCLE_RADIUS);
    const shelter = firstReal((s) => distance(s) < INNER_CIRCLE_RADIUS);
    expect(prepare).toBeGreaterThanOrEqual(30);
    expect(prepare).toBeLessThanOrEqual(60);
    expect(shelter).toBeGreaterThanOrEqual(150);
    expect(shelter).toBeLessThanOrEqual(180);
  });
});
