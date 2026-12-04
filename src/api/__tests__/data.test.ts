import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  FollowType,
  getLocationFollows,
  getOrCreateDevice,
  saveLocationFollows,
  searchLocations,
} from "../data";
import { getDistanceInMeters } from "../../shared";

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe("device (kept on the phone, no backend)", () => {
  it("creates a device the first time and reuses it afterwards", async () => {
    const first = await getOrCreateDevice();
    expect(first.id).toEqual(expect.any(String));
    expect(first.key).toBe(first.id);

    const second = await getOrCreateDevice();
    expect(second).toEqual(first);
  });

  it("stores the device as a JSON object, not a double-encoded string", async () => {
    const device = await getOrCreateDevice();
    const raw = await AsyncStorage.getItem("device");
    expect(JSON.parse(raw!)).toEqual(device);
  });
});

describe("location follows", () => {
  it("returns an empty list before anything is saved", async () => {
    expect(await getLocationFollows()).toEqual([]);
  });

  it("round-trips saved follows", async () => {
    const follows = [
      {
        location: {
          id: "venue-1",
          name: "Venue",
          lat: 1,
          lon: 2,
          point: { lat: 1, lon: 2 },
        },
        followType: FollowType.ALWAYS,
      },
    ];
    await saveLocationFollows(follows);
    expect(await getLocationFollows()).toEqual(follows);
  });
});

describe("searchLocations (Denver venues)", () => {
  it("returns the venues nearest first", async () => {
    const downtown = { lat: 39.7392, lon: -104.9903 };
    const venues = await searchLocations(downtown);
    expect(venues.length).toBeGreaterThanOrEqual(6);
    const distances = venues.map((v) => getDistanceInMeters(downtown, v.point));
    expect([...distances].sort((a, b) => a - b)).toEqual(distances);
    expect(venues[venues.length - 1].name).toBe("Red Rocks Amphitheatre");
  });

  it("respects the size limit", async () => {
    expect(
      await searchLocations({ lat: 39.74, lon: -104.99, size: 3 }),
    ).toHaveLength(3);
  });
});
