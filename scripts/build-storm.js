#!/usr/bin/env node
/**
 * Converts a recorded storm (CSV of strikes) into a compact, location-independent
 * replay file used by the simulated data layer.
 *
 * Each strike becomes [t, e, n]:
 *   t = seconds since the first strike
 *   e = metres east of the storm's centroid
 *   n = metres north of the storm's centroid
 *
 * Storing metres rather than degrees keeps the storm's true shape when it is
 * replayed at any latitude.
 *
 * Usage: node scripts/build-storm.js scripts/data/greeley-2023-06-30.csv src/simulation/storm.json
 */
const fs = require("fs");

const R = 6371000;
const rad = (d) => (d * Math.PI) / 180;

const [, , input, output] = process.argv;
if (!input || !output) {
  console.error("Usage: build-storm.js <input.csv> <output.json>");
  process.exit(1);
}

const [header, ...rows] = fs.readFileSync(input, "utf8").trim().split(/\r?\n/);
const cols = header.split(",");
const col = (name) => cols.indexOf(name);
const [iTs, iLat, iLon] = [col("timestamp"), col("lat"), col("long")];

// The source was captured by polling, so the same strike appears many times.
const unique = new Map();
for (const row of rows) {
  const f = row.split(",");
  const strike = { ts: Number(f[iTs]), lat: Number(f[iLat]), lon: Number(f[iLon]) };
  unique.set(`${strike.ts}:${strike.lat}:${strike.lon}`, strike);
}
const strikes = [...unique.values()].sort((a, b) => a.ts - b.ts);

const lat0 = strikes.reduce((s, x) => s + x.lat, 0) / strikes.length;
const lon0 = strikes.reduce((s, x) => s + x.lon, 0) / strikes.length;
const t0 = strikes[0].ts;

const offsets = strikes.map(({ ts, lat, lon }) => [
  ts - t0,
  Math.round(rad(lon - lon0) * R * Math.cos(rad(lat0))),
  Math.round(rad(lat - lat0) * R),
]);

const replay = {
  source: "Greeley, CO lightning, 30 June 2023 (recorded feed, de-duplicated)",
  recordedStart: new Date(t0 * 1000).toISOString(),
  durationSeconds: offsets[offsets.length - 1][0],
  count: offsets.length,
  format: "[secondsSinceStart, metresEast, metresNorth]",
  strikes: offsets,
};

fs.writeFileSync(output, JSON.stringify(replay));
console.log(`Wrote ${replay.count} strikes over ${(replay.durationSeconds / 60).toFixed(1)} min to ${output}`);
