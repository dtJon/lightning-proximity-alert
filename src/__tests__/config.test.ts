import { flag, num } from "../config";

describe("config parsing", () => {
  it("reads true/false flags case-insensitively", () => {
    expect(flag("true", false)).toBe(true);
    expect(flag("TRUE", false)).toBe(true);
    expect(flag("false", true)).toBe(false);
  });

  it("falls back when a flag is unset", () => {
    expect(flag(undefined, true)).toBe(true);
    expect(flag(undefined, false)).toBe(false);
  });

  it("treats anything other than true as false (fixes the old always-on demo flag)", () => {
    expect(flag("no", true)).toBe(false);
  });

  it("parses numbers and falls back on missing or bad values", () => {
    expect(num("2.5", 1)).toBe(2.5);
    expect(num(undefined, 30)).toBe(30);
    expect(num("", 30)).toBe(30);
    expect(num("abc", 30)).toBe(30);
  });
});
