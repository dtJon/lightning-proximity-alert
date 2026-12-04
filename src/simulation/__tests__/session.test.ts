import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  MOVE_RESET_METRES,
  ensureSession,
  replay,
  resetSession,
  sessionStrikes,
  virtualNow,
} from "../session";
import { SESSION_SECONDS } from "../replay";
import { nowSeconds } from "../../shared/time";

jest.mock("../../config", () => ({
  ...jest.requireActual("../../config"),
  simSpeed: 10,
}));

const DENVER = { lat: 39.7392, lon: -104.9903 };
const START = 1_800_000_000;
const setRealTime = (seconds: number) =>
  jest.setSystemTime(new Date(seconds * 1000));

beforeEach(async () => {
  jest.useFakeTimers();
  setRealTime(START);
  resetSession();
  await AsyncStorage.clear();
});

afterEach(() => {
  resetSession();
  jest.useRealTimers();
});

describe("the storm session", () => {
  it("starts at the first query, around that point, with the storm placed", async () => {
    const s = await ensureSession(DENVER);
    expect(s.origin).toEqual(DENVER);
    expect(s.startedAt).toBe(START);
    expect(sessionStrikes().length).toBeGreaterThan(280);
  });

  it("runs the clock simSpeed times faster, and nowSeconds() follows it", async () => {
    await ensureSession(DENVER);
    setRealTime(START + 60);
    expect(virtualNow()).toBe(START + 600);
    expect(nowSeconds()).toBe(START + 600);
  });

  it("keeps the session for nearby queries", async () => {
    const first = await ensureSession(DENVER);
    setRealTime(START + 30);
    const again = await ensureSession({ lat: 39.75, lon: -105.0 });
    expect(again).toBe(first);
  });

  it("carries on a saved session after a reload", async () => {
    const first = await ensureSession(DENVER);
    resetSession();
    setRealTime(START + 30);
    const again = await ensureSession(DENVER);
    expect(again).toEqual(first);
  });

  it("starts again once the storm and countdown are over", async () => {
    await ensureSession(DENVER);
    setRealTime(START + Math.ceil(SESSION_SECONDS / 10) + 1);
    const next = await ensureSession(DENVER);
    expect(next.startedAt).toBeGreaterThan(START);
  });

  it("starts again around a new point after moving far away", async () => {
    await ensureSession(DENVER);
    setRealTime(START + 5);
    const far = {
      lat: DENVER.lat + (MOVE_RESET_METRES + 10_000) / 111_320,
      lon: DENVER.lon,
    };
    const next = await ensureSession(far);
    expect(next.origin).toEqual(far);
  });

  it("replays from the start around the same place", async () => {
    await ensureSession(DENVER);
    setRealTime(START + 100);
    const next = await replay();
    expect(next!.startedAt).toBe(START + 100);
    expect(next!.origin).toEqual(DENVER);
  });
});
