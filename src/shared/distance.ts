import {
  IBbox,
  ICoords,
  ILatLon,
  ILatLonDeltas,
  ILatitudeLongitude,
  IRegion,
} from "./interfaces";

const R = 6371000; // Radius of the earth in meters

export const getBoundingBoxByCoordinatesAndDistance = (
  coords: ICoords,
  distanceInMeters: number,
): IBbox => {
  const bottomLeft = getPointByBearingAndDistance(
    coords,
    distanceInMeters,
    225,
  );
  const topRight = getPointByBearingAndDistance(coords, distanceInMeters, 45);
  return { bottomLeft, topRight };
};

export const getDistanceInMeters = (a: ICoords, b: ICoords): number => {
  const dLat = deg2rad(b.lat - a.lat); // deg2rad below
  const dLon = deg2rad(b.lon - a.lon);
  const n =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(a.lat)) *
      Math.cos(deg2rad(b.lat)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(n), Math.sqrt(1 - n));
  const d = R * c; // Distance in meters
  return d;
};

export const getLatLonDeltasByDistance = (
  { lat }: ICoords,
  distanceInMeters: number,
): ILatLonDeltas => {
  const latitude = deg2rad(lat);
  const d = distanceInMeters / R;
  const latDelta = rad2deg(d);
  const lonDelta = rad2deg(d / Math.cos(latitude));
  return { latitudeDelta: latDelta, longitudeDelta: lonDelta };
};

export const getPointByBearingAndDistance = (
  { lat, lon }: ICoords,
  distanceInMeters: number,
  bearing: number,
): ICoords => {
  const dist = distanceInMeters / R;
  const brng = deg2rad(bearing);

  const lat1 = deg2rad(lat);
  const lon1 = deg2rad(lon);

  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(dist) +
      Math.cos(lat1) * Math.sin(dist) * Math.cos(brng),
  );

  const lon2 =
    lon1 +
    Math.atan2(
      Math.sin(brng) * Math.sin(dist) * Math.cos(lat1),
      Math.cos(dist) - Math.sin(lat1) * Math.sin(lat2),
    );

  if (isNaN(lat2) || isNaN(lon2))
    throw "Error calculating point--did not get a valid lat or lon";

  return { lat: rad2deg(lat2), lon: rad2deg(lon2) } as ICoords;
};

export function deg2rad(deg: number) {
  return deg * (Math.PI / 180);
}

export function rad2deg(rad: number) {
  return rad / (Math.PI / 180);
}

export const createRegion = (
  coords: ICoords | undefined,
  width: number,
): IRegion => {
  if (!coords) return null!;
  const latLonDeltas = getLatLonDeltasByDistance(coords, width);
  const region = { ...toLatitudeLongitude(coords), ...latLonDeltas };
  return region;
};

export const toLatitudeLongitude = (obj: ILatLon): ILatitudeLongitude => {
  return { latitude: Number(obj.lat), longitude: Number(obj.lon), ...obj };
};

export const toLatLon = (obj: ILatitudeLongitude): ILatLon => {
  return { lat: Number(obj.latitude), lon: Number(obj.longitude), ...obj };
};

/**
 * The map is drawn full height with a panel covering its bottom `overlayHeight`
 * points. Returns a region whose requested area fills the visible part above the
 * panel and is centred there, by stretching the latitude span to the full map
 * height and moving the centre south by half the panel.
 */
export const fitRegionAboveOverlay = (
  region: IRegion,
  mapHeight: number,
  overlayHeight: number,
): IRegion => {
  const visibleHeight = mapHeight - overlayHeight;
  if (!region || mapHeight <= 0 || overlayHeight <= 0 || visibleHeight <= 0) {
    return region;
  }
  const latitudeDelta = (region.latitudeDelta * mapHeight) / visibleHeight;
  const latitude =
    region.latitude - (latitudeDelta * overlayHeight) / (2 * mapHeight);
  return { ...region, latitude, latitudeDelta };
};
