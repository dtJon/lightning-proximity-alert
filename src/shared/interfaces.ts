export enum FollowType {
  NEVER = "NEVER",
  ALWAYS = "ALWAYS",
  NEAR = "NEAR",
}

/**
 * Callback function type for use with any subscription that saves to state. T is the type of the value that is returned from the subscription, e.g. "Flash[]"
 * @param value The value that is returned from the subscription to the setState function
 * @returns void
 */
export type CallbackFunction<T> = (value: T) => void;

/**
 * Key interface for DeviceLocationFollow
 * @param location Instance of the location that is followed
 * @param device Instance of the device that is following the location
 * @param follow What type of follow this is--always, never, or when nearby
 */
export interface IDeviceLocationFollow extends ILocationFollow {
  location: ILocation;
  device: IDevice;
  followType: FollowType;
}

/**
 * Key interface for LocationFollow
 * @param location Instance of the location that is followed
 * @param follow What type of follow this is--always, never, or when nearby
 */
export interface ILocationFollow {
  location: ILocation;
  followType: FollowType;
}

export interface IID {
  id: string;
}

export interface IPoint {
  point: ICoords;
}

export interface ILatitudeLongitude {
  latitude: number;
  longitude: number;
}
export interface ILatLonDeltas {
  latitudeDelta: number;
  longitudeDelta: number;
}

export interface ILatLon extends ICoords {
  lat: number;
  lon: number;
}

export interface IRegion extends ILatLonDeltas, ILatitudeLongitude {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
}

export interface IName {
  name: string;
}

export interface IBbox {
  bottomLeft: ICoords;
  topRight: ICoords;
}

export interface ICoords {
  lat: number;
  lon: number;
}

export interface IDistanceInMeters {
  distanceInMeters?: number;
}

export enum Age {
  newest = "newest",
  newer = "newer",
  middle = "middle",
  oldest = "oldest",
  expired = "expired",
}

export enum Distance {
  near = "near",
  mid = "mid",
  far = "far",
}

export interface IStrike extends IID, IDistanceInMeters, IPoint, ILocation {
  point: ICoords;
  timestamp: number;
  id: string;
  distanceMeters?: number;
  age?: Age;
  distance?: Distance;
  dateTimeISO?: string;
  pulseType?: string;
}

export interface INearMidFar {
  near: IStrike[];
  mid: IStrike[];
  far: IStrike[];
}

export interface ICoordinates {
  coords: ICoords;
  timestamp?: number;
  id?: string;
}

export interface ILocation extends ICoords, IID {
  point: ICoords;
  id: string;
  name?: string;
}

export interface ISiteLocation extends ILocation {
  point: ICoords;
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  zip: string;
}

export interface IDevice {
  id: string;
  key: string;
  permissionGranted: any;
  permissionDate: string;
}

export type EnumDictionary<T extends string | symbol | number, U> = {
  [K in T]: U;
};

export interface ISearchLocationsQuery extends ILatLon {
  lat: number;
  lon: number;
  queryString?: string;
  size?: number;
}

export interface ISearchStrikesQuery extends ILatLon {
  lat: number;
  lon: number;
  secondsAgo: number;
  distanceKm: number;
  size?: number;
}
