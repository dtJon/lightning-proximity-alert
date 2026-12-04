const FIVE_MILES_IN_METERS = 8046.72;
const FIFTEEN_MILES_IN_METERS = 24140.2;

const TEN_MILES_IN_METERS = 16093.4;
const THIRTY_MILES_IN_METERS = 48280.2;
const TWENTY_MILES_IN_METERS = 32186.9;

export const INNER_CIRCLE_RADIUS = TEN_MILES_IN_METERS;
export const OUTER_CIRCLE_RADIUS = TWENTY_MILES_IN_METERS;

export const MILE_IN_METERS = 1609;
export const OUTER_CIRCLE_DIAMETER = OUTER_CIRCLE_RADIUS * 2;

/** Strikes this far away are worth watching; the map shows this radius. */
export const WATCH_RADIUS_METERS = THIRTY_MILES_IN_METERS;

/** Width of the map: the watch radius on each side plus 10% padding. */
export const BOUNDING_WIDTH_METERS = WATCH_RADIUS_METERS * 2 * 1.1;

export const NEAR_LABEL_TEXT = "10 Miles";
export const MID_LABEL_TEXT = "20 Miles";
