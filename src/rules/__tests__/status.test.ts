import {
  COUNTDOWN_DURATION_SECONDS,
  countdownSecondsLeft,
  formatCountdown,
  isStormNear,
  statusFor,
} from "../status";
import { SafetyStatus } from "../../api/safety-status-config";
import { IStrike } from "../../shared";

const strike = (id: string): IStrike => ({
  id,
  timestamp: 0,
  point: { lat: 0, lon: 0 },
  lat: 0,
  lon: 0,
});

describe("statusFor", () => {
  it("is all clear with nothing within 20 miles", () => {
    expect(statusFor({ near: [], mid: [] })).toBe(SafetyStatus.ALL_CLEAR);
  });

  it("is prepare with a strike within 20 miles only", () => {
    expect(statusFor({ near: [], mid: [strike("a")] })).toBe(
      SafetyStatus.PREPARE_TO_SHELTER,
    );
  });

  it("is shelter with any strike within 10 miles, whatever else", () => {
    expect(statusFor({ near: [strike("a")], mid: [] })).toBe(
      SafetyStatus.SHELTER_IMMEDIATELY,
    );
    expect(statusFor({ near: [strike("a")], mid: [strike("b")] })).toBe(
      SafetyStatus.SHELTER_IMMEDIATELY,
    );
  });
});

describe("countdownSecondsLeft", () => {
  it("starts at 30 minutes at the strike", () => {
    expect(countdownSecondsLeft(1000, 1000)).toBe(COUNTDOWN_DURATION_SECONDS);
    expect(COUNTDOWN_DURATION_SECONDS).toBe(1800);
  });

  it("counts down from the strike time, not from when it was seen", () => {
    expect(countdownSecondsLeft(1000 + 600, 1000)).toBe(1200);
  });

  it("stops at zero and never goes negative", () => {
    expect(countdownSecondsLeft(1000 + 1800, 1000)).toBe(0);
    expect(countdownSecondsLeft(1000 + 5000, 1000)).toBe(0);
  });
});

describe("formatCountdown", () => {
  it("shows MM:SS", () => {
    expect(formatCountdown(1800)).toBe("30:00");
    expect(formatCountdown(1780)).toBe("29:40");
    expect(formatCountdown(65)).toBe("01:05");
    expect(formatCountdown(0)).toBe("00:00");
  });

  it("never shows a negative time", () => {
    expect(formatCountdown(-1)).toBe("00:00");
  });
});

describe("isStormNear", () => {
  it("is true for Prepare and Shelter only", () => {
    expect(isStormNear(SafetyStatus.DEFAULT)).toBe(false);
    expect(isStormNear(SafetyStatus.ALL_CLEAR)).toBe(false);
    expect(isStormNear(SafetyStatus.PREPARE_TO_SHELTER)).toBe(true);
    expect(isStormNear(SafetyStatus.SHELTER_IMMEDIATELY)).toBe(true);
  });
});
