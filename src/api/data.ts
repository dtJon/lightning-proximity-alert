import "@azure/core-asynciterator-polyfill";
import {
  IStrike,
  ISearchStrikesQuery,
  ISearchLocationsQuery,
  ILocation,
  IDevice,
  ILocationFollow,
  ICoords,
} from "../shared";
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
      Math.pow(10, 12) + Math.random() * 9 * Math.pow(10, 12)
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
    strikes ? strikes.length : undefined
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
  value: any
): Promise<void> => {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error("Error saving data:", error);
  }
};

const retrieveLocalData = async <T = string>(
  key: string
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
  locationFollows: ILocationFollow[]
): Promise<void> => {
  await saveLocalData(LocalStorageKey.LocationFollows, locationFollows);
};

export const searchLocations = async ({
  lat,
  lon,
  queryString = "*",
  size = 50,
}: ISearchLocationsQuery): Promise<ILocation[]> => {
  const searchLocationsPath = `locations/distance`;

  const results = await search<ILocation>(searchLocationsPath, {
    lat,
    lon,
    queryString,
    size,
  });
  return results.map((r) => ({
    point: { lat: Number(r.point.lat), lon: Number(r.point.lon) },
    id: r.id,
    name: r.name,
  })) as ILocation[];
};

/**
 * Answers the same "<index>/<query>" search paths the retired AWS search API served.
 * Replaced by the simulated storm in the next step; returns no results until then.
 */
const search = async <T>(
  _path: string,
  _queryStringParams?: IKeyValue
): Promise<T[]> => {
  return [];
};

interface IKeyValue {
  [key: string]: string | number | boolean;
}

export const getLocationFollows = async (): Promise<ILocationFollow[]> => {
  const deviceLocationFollows = await retrieveLocalData<ILocationFollow[]>(
    LocalStorageKey.LocationFollows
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

