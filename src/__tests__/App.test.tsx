import React from "react";
import { render, screen, waitFor } from "@testing-library/react-native";
import App from "../../App";

jest.useFakeTimers();

describe("App smoke test", () => {
  it("renders the header, map and controls once the location is known", async () => {
    await render(<App />);

    expect(await screen.findByText(/Lightning Proximity/)).toBeTruthy();
    await waitFor(() =>
      expect(screen.getByText("SELECT FACILITY")).toBeTruthy(),
    );
    // The facility list is always shown, nearest Denver venues included.
    expect(await screen.findByText("Coors Field")).toBeTruthy();
    expect(screen.getByText("30-MINUTE STRIKE COUNTER")).toBeTruthy();
    expect(screen.getByTestId("MapView")).toBeTruthy();
    expect(screen.getByText(/minutes of historical strikes/)).toBeTruthy();
  });
});
