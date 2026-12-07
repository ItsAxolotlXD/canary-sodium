// @vitest-environment jsdom
import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProjectOdion } from "./ProjectOdion";
import { ODION_STORAGE_KEY, PC_SETTINGS_STORAGE_KEY } from "../services/odionStorage";

describe("ProjectOdion Date & time, Accessibility & About Sodium tabs", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove(
      "accessibility-high-contrast",
      "accessibility-grayscale",
    );
    if (typeof globalThis.PointerEvent === "undefined") {
      globalThis.PointerEvent = MouseEvent as unknown as typeof PointerEvent;
    }
    if (typeof globalThis.ResizeObserver === "undefined") {
      globalThis.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
    }
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove(
      "accessibility-high-contrast",
      "accessibility-grayscale",
    );
  });

  it("renders interactive Date & time settings and persists 24-hour clock, seconds, and sync", async () => {
    render(<ProjectOdion navigate={vi.fn()} routeState={{ appSection: "datetime" }} />);

    expect(screen.getByRole("heading", { name: "Date and time" })).toBeInTheDocument();

    const use24hSwitch = screen.getByRole("switch", { name: "24-hour clock" });
    expect(use24hSwitch.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(use24hSwitch);
    expect(use24hSwitch.getAttribute("aria-checked")).toBe("true");

    const secondsSwitch = screen.getByRole("switch", { name: "Show seconds in taskbar clock" });
    fireEvent.click(secondsSwitch);
    expect(secondsSwitch.getAttribute("aria-checked")).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "Sync now" }));

    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem(ODION_STORAGE_KEY) || "{}");
      expect(saved.use24HourClock).toBe(true);
      expect(saved.showSecondsInClock).toBe(true);
      expect(typeof saved.lastTimeSyncAt).toBe("string");
      expect(saved.lastTimeSyncAt.length).toBeGreaterThan(0);
    });
  });

  it("toggles Accessibility visual filters & updates HTML classes cleanly", () => {
    render(<ProjectOdion navigate={vi.fn()} routeState={{ appSection: "accessibility" }} />);

    expect(screen.getByRole("heading", { name: "Accessibility" })).toBeInTheDocument();

    const grayscaleSwitch = screen.getByRole("switch", { name: "Grayscale color filter" });
    fireEvent.click(grayscaleSwitch);
    expect(document.documentElement.classList.contains("accessibility-grayscale")).toBe(true);

    const contrastSwitch = screen.getByRole("switch", { name: "High contrast mode" });
    fireEvent.click(contrastSwitch);
    expect(document.documentElement.classList.contains("accessibility-high-contrast")).toBe(true);

    const saved = JSON.parse(localStorage.getItem(ODION_STORAGE_KEY) || "{}");
    expect(saved.grayscaleFilter).toBe(true);
    expect(saved.highContrast).toBe(true);
  });

  it("renders About Sodium specifications and supports inline PC rename", () => {
    render(<ProjectOdion navigate={vi.fn()} routeState={{ appSection: "about-sodium" }} />);

    expect(screen.getByRole("heading", { name: "About Sodium" })).toBeInTheDocument();
    expect(screen.getByText("Device specifications")).toBeInTheDocument();
    expect(screen.getByText("Sodium specifications")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Rename this PC" }));
    const input = screen.getByLabelText("New PC name");
    fireEvent.change(input, { target: { value: "sodium-workstation" } });
    fireEvent.submit(screen.getByRole("dialog", { name: "Rename your PC" }));

    const savedPc = JSON.parse(localStorage.getItem(PC_SETTINGS_STORAGE_KEY) || "{}");
    expect(savedPc.deviceName).toBe("sodium-workstation");
    expect(screen.getAllByText("sodium-workstation").length).toBeGreaterThan(0);
  });
});
