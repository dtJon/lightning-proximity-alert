import { Dimensions } from "react-native";

/**
 * Height of the status/control panel that sits over the bottom of the map.
 * The map is full screen underneath it, so the map pads its bottom edge by
 * this much to keep the centred point (you, or the selected facility) visible.
 */
export const CONTROL_PANEL_HEIGHT = Math.round(
  Dimensions.get("window").height * 0.4,
);
