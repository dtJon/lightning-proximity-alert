/* global jest */
require("react-native-gesture-handler/jestSetup");
// Native modules that have no JavaScript implementation in the test environment.
jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock")
);

jest.mock("react-native-maps", () => {
  const React = require("react");
  const { View } = require("react-native");
  const mock = (name) => {
    const Component = React.forwardRef((props, ref) =>
      React.createElement(View, { ...props, ref, testID: props.testID ?? name })
    );
    Component.displayName = name;
    return Component;
  };
  const MapView = mock("MapView");
  return { __esModule: true, default: MapView, Marker: mock("Marker"), Circle: mock("Circle") };
});

jest.mock("expo-location", () => ({
  requestForegroundPermissionsAsync: jest.fn(async () => ({ status: "granted" })),
  getCurrentPositionAsync: jest.fn(async () => ({
    coords: { latitude: 39.7392, longitude: -104.9903 },
  })),
}));
