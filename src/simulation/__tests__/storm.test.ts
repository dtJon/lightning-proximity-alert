import { execFileSync } from "child_process";
import { mkdtempSync, readFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";

const storm = require("../storm.json");
const ROOT = join(__dirname, "../../..");

describe("recorded storm replay file", () => {
  it("holds the 319 de-duplicated Greeley strikes", () => {
    expect(storm.count).toBe(319);
    expect(storm.strikes).toHaveLength(319);
  });

  it("is sorted by time and starts at zero", () => {
    const times = storm.strikes.map(([t]: number[]) => t);
    expect(times[0]).toBe(0);
    expect([...times].sort((a, b) => a - b)).toEqual(times);
    expect(times[times.length - 1]).toBe(storm.durationSeconds);
  });

  it("is centred on the storm, within about 40 km in every direction", () => {
    for (const [, east, north] of storm.strikes) {
      expect(Math.abs(east)).toBeLessThan(40_000);
      expect(Math.abs(north)).toBeLessThan(40_000);
    }
    const meanEast =
      storm.strikes.reduce((s: number, [, e]: number[]) => s + e, 0) /
      storm.count;
    expect(Math.abs(meanEast)).toBeLessThan(100);
  });

  it("is reproduced exactly from the committed CSV by the build script", () => {
    const out = join(mkdtempSync(join(tmpdir(), "storm-")), "storm.json");
    execFileSync("node", [
      join(ROOT, "scripts/build-storm.js"),
      join(ROOT, "scripts/data/greeley-2023-06-30.csv"),
      out,
    ]);
    expect(readFileSync(out, "utf8")).toBe(
      readFileSync(join(ROOT, "src/simulation/storm.json"), "utf8"),
    );
  });
});
