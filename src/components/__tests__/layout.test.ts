import {
  MIN_FACILITY_LIST_HEIGHT,
  STATUS_PANEL_HEIGHT,
  mapHeightFor,
} from "../layout";

describe("mapHeightFor", () => {
  it("makes the map square on a tall phone", () => {
    // iPhone 16 Pro Max content area below the header.
    expect(mapHeightFor(440, 855)).toBe(440);
  });

  it("leaves room for the panel and the list on a short phone", () => {
    const height = 560;
    const map = mapHeightFor(375, height);
    expect(map).toBeLessThan(375);
    expect(height - map - STATUS_PANEL_HEIGHT).toBe(MIN_FACILITY_LIST_HEIGHT);
  });

  it("is zero before the screen has been measured", () => {
    expect(mapHeightFor(0, 0)).toBe(0);
  });
});
