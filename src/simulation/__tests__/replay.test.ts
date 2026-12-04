import {
  ALL_CLEAR_SECONDS,
  LEAD_IN_SECONDS,
  PLAYBACK_SECONDS,
  SESSION_SECONDS,
  placeStrikes,
  searchStrikes,
} from "../replay";
import {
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
  it("places all 319 strikes inside the playback, as IStrike", () => {
    expect(strikes).toHaveLength(319);
    for (const s of strikes) {
      expect(s.id).toMatch(/^sim-t-\d+$/);
      expect(s.timestamp).toBeGreaterThanOrEqual(
        session.startedAt + LEAD_IN_SECONDS,
      );
      expect(s.timestamp).toBeLessThanOrEqual(
        session.startedAt + LEAD_IN_SECONDS + PLAYBACK_SECONDS,
      );
      expect(s.point).toEqual({ lat: s.lat, lon: s.lon });
      expect(new Date(s.dateTimeISO!).getTime()).toBe(s.timestamp * 1000);
    }
    expect(new Set(strikes.map((s) => s.id)).size).toBe(319);
  });
});

describe("searchStrikes", () => {
  const mid = session.startedAt + LEAD_IN_SECONDS + PLAYBACK_SECONDS / 2;

  it("returns nothing before the storm starts", () => {
    expect(query(session.startedAt + LEAD_IN_SECONDS - 1)).toEqual([]);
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
