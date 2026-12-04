import {
  fitRegionAboveOverlay,
  createRegion,
  getBoundingBoxByCoordinatesAndDistance,
  getDistanceInMeters,
  getLatLonDeltasByDistance,
  getPointByBearingAndDistance,
  toLatLon,
  toLatitudeLongitude,
} from "../distance";
import {
  BOUNDING_WIDTH_METERS,
  INNER_CIRCLE_RADIUS,
  OUTER_CIRCLE_RADIUS,
} from "../safety-status-distances";

const DENVER = { lat: 39.7392, lon: -104.9903 };
const BOULDER = { lat: 40.015, lon: -105.2705 };

describe("getDistanceInMeters", () => {
  it("is zero for the same point", () => {
    expect(getDistanceInMeters(DENVER, DENVER)).toBe(0);
  });

  it("matches the known Denver to Boulder distance (about 38.8 km)", () => {
    expect(getDistanceInMeters(DENVER, BOULDER)).toBeCloseTo(38_800, -3);
  });

  it("is symmetric", () => {
    expect(getDistanceInMeters(DENVER, BOULDER)).toBeCloseTo(
      getDistanceInMeters(BOULDER, DENVER),
      6,
    );
  });

  it("measures one degree of latitude as about 111.2 km", () => {
    expect(
      getDistanceInMeters({ lat: 0, lon: 0 }, { lat: 1, lon: 0 }),
    ).toBeCloseTo(111_195, -1);
  });
});

describe("getPointByBearingAndDistance", () => {
  it.each([0, 45, 90, 180, 270])(
    "lands the requested distance away on bearing %i",
    (bearing) => {
      const point = getPointByBearingAndDistance(DENVER, 10_000, bearing);
      expect(getDistanceInMeters(DENVER, point)).toBeCloseTo(10_000, 0);
    },
  );

  it("moves north on bearing 0 and east on bearing 90", () => {
    const north = getPointByBearingAndDistance(DENVER, 5_000, 0);
    const east = getPointByBearingAndDistance(DENVER, 5_000, 90);
    expect(north.lat).toBeGreaterThan(DENVER.lat);
    expect(north.lon).toBeCloseTo(DENVER.lon, 6);
    expect(east.lon).toBeGreaterThan(DENVER.lon);
  });
});

describe("bounding boxes and regions", () => {
  it("puts the bounding box corners on either side of the centre", () => {
    const { bottomLeft, topRight } = getBoundingBoxByCoordinatesAndDistance(
      DENVER,
      20_000,
    );
    expect(bottomLeft.lat).toBeLessThan(DENVER.lat);
    expect(bottomLeft.lon).toBeLessThan(DENVER.lon);
    expect(topRight.lat).toBeGreaterThan(DENVER.lat);
    expect(topRight.lon).toBeGreaterThan(DENVER.lon);
  });

  it("widens the longitude delta away from the equator", () => {
    const equator = getLatLonDeltasByDistance({ lat: 0, lon: 0 }, 10_000);
    const denver = getLatLonDeltasByDistance(DENVER, 10_000);
    expect(denver.latitudeDelta).toBeCloseTo(equator.latitudeDelta, 10);
    expect(denver.longitudeDelta).toBeGreaterThan(equator.longitudeDelta);
  });

  it("creates a map region centred on the coordinates", () => {
    const region = createRegion(DENVER, BOUNDING_WIDTH_METERS);
    expect(region.latitude).toBe(DENVER.lat);
    expect(region.longitude).toBe(DENVER.lon);
    expect(region.latitudeDelta).toBeGreaterThan(0);
  });

  it("returns null for a region with no coordinates", () => {
    expect(createRegion(undefined, 1000)).toBeNull();
  });

  it("converts between lat/lon and latitude/longitude shapes", () => {
    expect(toLatitudeLongitude(DENVER)).toMatchObject({
      latitude: 39.7392,
      longitude: -104.9903,
    });
    expect(toLatLon({ latitude: 1, longitude: 2 })).toMatchObject({
      lat: 1,
      lon: 2,
    });
  });
});

describe("safety distances", () => {
  it("uses 10-mile and 20-mile alert rings", () => {
    expect(INNER_CIRCLE_RADIUS / 1609.34).toBeCloseTo(10, 1);
    expect(OUTER_CIRCLE_RADIUS / 1609.34).toBeCloseTo(20, 1);
  });

  it("fits the outer ring inside the location view", () => {
    expect(BOUNDING_WIDTH_METERS).toBeGreaterThan(OUTER_CIRCLE_RADIUS * 2);
  });
});

describe("fitRegionAboveOverlay", () => {
  const region = {
    latitude: 40,
    longitude: -105,
    latitudeDelta: 1,
    longitudeDelta: 1,
  };

  it("returns the region unchanged when there is no overlay or layout yet", () => {
    expect(fitRegionAboveOverlay(region, 0, 300)).toEqual(region);
    expect(fitRegionAboveOverlay(region, 800, 0)).toEqual(region);
    expect(fitRegionAboveOverlay(region, 300, 300)).toEqual(region);
  });

  it("puts the requested centre in the middle of the visible area", () => {
    const mapHeight = 800;
    const overlay = 320;
    const fitted = fitRegionAboveOverlay(region, mapHeight, overlay);
    // The requested span fills the visible part above the panel.
    expect(
      fitted.latitudeDelta * ((mapHeight - overlay) / mapHeight),
    ).toBeCloseTo(1);
    // Screen y of the requested centre, measured from the top of the map.
    const top = fitted.latitude + fitted.latitudeDelta / 2;
    const y = ((top - region.latitude) / fitted.latitudeDelta) * mapHeight;
    expect(y).toBeCloseTo((mapHeight - overlay) / 2);
    expect(fitted.longitude).toBe(region.longitude);
  });
});
