import {
  IStrike,
  ISearchStrikesQuery,
  ISearchLocationsQuery,
  ILocation,
  IDevice,
  ILocationFollow,
  ICoords,
  ISiteLocation,
  getDistanceInMeters,
} from "../shared";
import { DENVER_VENUES } from "./venues";
import { ensureSession, sessionStrikes } from "../simulation/session";
import { searchStrikes } from "../simulation/replay";
import { nowSeconds } from "../shared/time";
import AsyncStorage from "@react-native-async-storage/async-storage";

export const QUERY_STRIKES_LIMIT = 200;

export * from "../shared";
export * from "./safety-status-config";

enum LocalStorageKey {
  Device = "device",
  LocationFollows = "locationFollows",
}

const getUniqueId = () => {
  const uid =
    Date.now().toString(36) +
    Math.floor(
      Math.pow(10, 12) + Math.random() * 9 * Math.pow(10, 12),
    ).toString(36);
  return uid;
};

export const searchStrikesByCoordinates = async ({
  lat,
  lon,
  distanceKm,
  secondsAgo,
  size = QUERY_STRIKES_LIMIT,
}: ISearchStrikesQuery): Promise<IStrike[]> => {
  const searchStrikesPath = `strikes/distance`;

  const strikes = await search<IStrike>(searchStrikesPath, {
    lat,
    lon,
    secondsAgo,
    distanceKm,
    size,
  });

  console.log(
    `searchStrikesByCoordinates strikes at ${lat},${lon}: `,
    strikes ? strikes.length : undefined,
  );
  return strikes || [];
};

export const createDemoStrikes = async (_coords: ICoords): Promise<void> => {
  // The server-side random strike generator was retired with the AWS backend.
  // Strikes now come from the local storm replay (see src/simulation).
};

export const getLocationById = async (id: string): Promise<string> => {
  //  const location = await DataStore.query(SiteLocation, (l) => l.id.eq(id));
  //  return location[0].name;
  throw new Error("Not implemented");
};

const saveLocalData = async (
  key: LocalStorageKey,
  value: any,
): Promise<void> => {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error("Error saving data:", error);
  }
};

const retrieveLocalData = async <T = string>(
  key: string,
): Promise<T | null> => {
  try {
    const value = await AsyncStorage.getItem(key);
    if (value !== null) {
      if (value.startsWith("{") || value.startsWith("[")) {
        return JSON.parse(value);
      } else {
        return value as T;
      }
    } else {
      return null;
    }
  } catch (error) {
    console.error("Error retrieving local data:", error);
    throw error;
  }
};

const createDevice = async (deviceId?: string): Promise<IDevice> => {
  const id = deviceId || getUniqueId();
  const newDevice: IDevice = {
    id: id,
    key: id,
    permissionDate: new Date().toISOString(),
    permissionGranted: true,
  };

  return newDevice;
};

export const saveLocationFollows = async (
  locationFollows: ILocationFollow[],
): Promise<void> => {
  await saveLocalData(LocalStorageKey.LocationFollows, locationFollows);
};

export const searchLocations = async ({
  lat,
  lon,
  size = 50,
}: ISearchLocationsQuery): Promise<ISiteLocation[]> => {
  const origin = { lat, lon };
  return DENVER_VENUES.map((venue) => ({
    venue,
    distance: getDistanceInMeters(origin, venue.point),
  }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, size)
    .map(({ venue }) => venue);
};

/**
 * Answers the "strikes/distance" search the retired AWS search API served,
 * from the simulated storm replayed around the session origin.
 */
const search = async <T>(
  path: string,
  queryStringParams: IKeyValue,
): Promise<T[]> => {
  if (path !== "strikes/distance") return [];
  const query = queryStringParams as unknown as ISearchStrikesQuery;
  await ensureSession(query);
  return searchStrikes(sessionStrikes(), query, nowSeconds()) as T[];
};

interface IKeyValue {
  [key: string]: string | number | boolean;
}

export const getLocationFollows = async (): Promise<ILocationFollow[]> => {
  const deviceLocationFollows = await retrieveLocalData<ILocationFollow[]>(
    LocalStorageKey.LocationFollows,
  );

  return deviceLocationFollows || [];
};

export const getOrCreateDevice = async (): Promise<IDevice> => {
  const device = await retrieveLocalData<IDevice>(LocalStorageKey.Device);
  if (device) {
    return device;
  }
  const newDevice = await createDevice();
  await saveLocalData(LocalStorageKey.Device, newDevice);
  return newDevice;
};
