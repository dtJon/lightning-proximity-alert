import React from "react";
import { render, screen, waitFor } from "@testing-library/react-native";
import App from "../../App";

jest.useFakeTimers();

describe("App smoke test", () => {
  it("renders the header, map and controls once the location is known", async () => {
    await render(<App />);

    expect(await screen.findByText(/Lightning Proximity/)).toBeTruthy();
    await waitFor(() =>
      expect(screen.getByText(/Show Locations/)).toBeTruthy(),
    );
    expect(screen.getByTestId("MapView")).toBeTruthy();
    expect(screen.getByText(/minutes of historical strikes/)).toBeTruthy();
    // Demo mode is on by default, at 3x.
    expect(screen.getByText("Demo Mode 3x")).toBeTruthy();
  });
});
