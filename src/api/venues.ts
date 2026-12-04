import { ISiteLocation } from "../shared";

/**
 * Outdoor venues around Denver, used as the facility list until people can add
 * their own. Coordinates are approximate centres of each venue.
 */
const VENUES: Omit<ISiteLocation, "lat" | "lon">[] = [
  {
    id: "venue-coors-field",
    name: "Coors Field",
    address: "2001 Blake St",
    city: "Denver",
    state: "CO",
    zip: "80205",
    point: { lat: 39.7559, lon: -104.9942 },
  },
  {
    id: "venue-empower-field",
    name: "Empower Field at Mile High",
    address: "1701 Bryant St",
    city: "Denver",
    state: "CO",
    zip: "80204",
    point: { lat: 39.7439, lon: -105.0201 },
  },
  {
    id: "venue-dsg-park",
    name: "Dick's Sporting Goods Park",
    address: "6000 Victory Way",
    city: "Commerce City",
    state: "CO",
    zip: "80022",
    point: { lat: 39.8056, lon: -104.8919 },
  },
  {
    id: "venue-red-rocks",
    name: "Red Rocks Amphitheatre",
    address: "18300 W Alameda Pkwy",
    city: "Morrison",
    state: "CO",
    zip: "80465",
    point: { lat: 39.6654, lon: -105.2057 },
  },
  {
    id: "venue-washington-park",
    name: "Washington Park",
    address: "S Downing St & E Virginia Ave",
    city: "Denver",
    state: "CO",
    zip: "80209",
    point: { lat: 39.6995, lon: -104.97 },
  },
  {
    id: "venue-city-park-golf",
    name: "City Park Golf Course",
    address: "3181 E 23rd Ave",
    city: "Denver",
    state: "CO",
    zip: "80205",
    point: { lat: 39.7505, lon: -104.947 },
  },
  {
    id: "venue-infinity-park",
    name: "Infinity Park",
    address: "4599 E Tennessee Ave",
    city: "Glendale",
    state: "CO",
    zip: "80246",
    point: { lat: 39.702, lon: -104.935 },
  },
  {
    id: "venue-sloans-lake",
    name: "Sloan's Lake Park",
    address: "1700 N Sheridan Blvd",
    city: "Denver",
    state: "CO",
    zip: "80212",
    point: { lat: 39.748, lon: -105.045 },
  },
];

export const DENVER_VENUES: ISiteLocation[] = VENUES.map((venue) => ({
  ...venue,
  lat: venue.point.lat,
  lon: venue.point.lon,
}));
