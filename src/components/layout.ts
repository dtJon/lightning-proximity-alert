/**
 * Home screen layout, top to bottom: a square map, the status panel, then the
 * facility list. Alerts are about strikes within about 30 miles of a point, so
 * the area that matters is a circle and a square map shows it best.
 */

/** Height of the status panel (strike counts, status and countdown). */
export const STATUS_PANEL_HEIGHT = 190;

/** The facility list is never squeezed below this; the map gives way first. */
export const MIN_FACILITY_LIST_HEIGHT = 150;

/**
 * Height of the map for a screen area of `width` x `height`: square, unless the
 * screen is too short to fit the panel and the list below a square map.
 */
export const mapHeightFor = (width: number, height: number): number =>
  Math.max(
    0,
    Math.min(width, height - STATUS_PANEL_HEIGHT - MIN_FACILITY_LIST_HEIGHT),
  );
